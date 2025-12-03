import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { AppointmentConfirmationToken } from './entities/appointment-confirmation-token.entity';
import { AppointmentCancellationToken } from './entities/appointment-cancellation-token.entity';
import { AppointmentBookingMetadata } from './entities/appointment-booking-metadata.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { rrulestr, RRule } from 'rrule';
import { DateTime } from 'luxon';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import * as crypto from 'crypto';
import { MailService } from '@/mail/mail.service';
import { FormSubmissionService } from '@/modules/forms/services/form-submission.service';
import { AppointmentPluginSyncService } from './services/appointment-plugin-sync.service';
import { PluginQueryService } from '@/plugin-system/core/services/plugin-query.service';
import {
  PluginDataType,
  ExternalAppointment,
} from '@/plugin-system/core/interfaces/plugin.interface';

@Injectable()
export class AppointmentsService {
  private static readonly CONFIRMATION_TOKEN_BYTES = 32;
  private static readonly CONFIRMATION_EXPIRY_HOURS = 24;

  constructor(
    @InjectPinoLogger(AppointmentsService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,

    @InjectRepository(AppointmentConfirmationToken)
    private readonly confirmationTokenRepo: Repository<AppointmentConfirmationToken>,

    @InjectRepository(AppointmentCancellationToken)
    private readonly cancellationTokenRepo: Repository<AppointmentCancellationToken>,

    @InjectRepository(AppointmentBookingMetadata)
    private readonly bookingMetadataRepo: Repository<AppointmentBookingMetadata>,

    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,

    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepo: Repository<TimeSegment>,

    @InjectRepository(Contributor)
    private readonly contributorRepo: Repository<Contributor>,

    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,

    private readonly mailService: MailService,
    private readonly formSubmissionService: FormSubmissionService,
    private readonly eventEmitter: EventEmitter2,
    private readonly appointmentSyncService: AppointmentPluginSyncService,
    @Inject(PluginQueryService)
    private readonly pluginQueryService: PluginQueryService,
  ) {}

  async create(calendarId: string, dto: CreateAppointmentDto) {
    const calendar = await this.calendarRepo.findOne({
      where: { id: calendarId },
      relations: ['icon', 'organization'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    const start = DateTime.fromISO(dto.start, { zone: 'utc' });
    const end = DateTime.fromISO(dto.end, { zone: 'utc' });

    if (!start.isValid || !end.isValid || start >= end) {
      throw new BadRequestException('Invalid appointment time range');
    }

    const hasConflict = await this.checkForConflicts(
      calendarId,
      start.toJSDate(),
      end.toJSDate(),
    );

    if (hasConflict) {
      throw new BadRequestException(
        'Appointment conflicts with existing appointment',
      );
    }

    const requiresConfirmation = calendar.confirmationRequired;
    const status = requiresConfirmation
      ? AppointmentStatus.PENDING
      : AppointmentStatus.CONFIRMED;

    const startJS = start.toJSDate();
    const endJS = end.toJSDate();

    const segments = await this.timeSegmentRepo.find({
      where: { calendar: { id: calendarId } },
    });

    const isInsideTimeSegments = segments.some((segment) => {
      let rruleObj: RRule;
      try {
        rruleObj = rrulestr(segment.rrule) as RRule;
      } catch {
        return false;
      }

      const dayStart = start.startOf('day').toJSDate();
      const dayEnd = start.endOf('day').toJSDate();
      const occurrences = rruleObj.between(dayStart, dayEnd, true);

      const [startHour, startMinute] = segment.startTime.split(':').map(Number);
      const [endHour, endMinute] = segment.endTime.split(':').map(Number);

      return occurrences.some((occurrence) => {
        const segmentStart = DateTime.fromJSDate(occurrence)
          .setZone('utc')
          .set({
            hour: startHour,
            minute: startMinute,
            second: 0,
            millisecond: 0,
          })
          .toJSDate();

        const segmentEnd = DateTime.fromJSDate(occurrence)
          .setZone('utc')
          .set({ hour: endHour, minute: endMinute, second: 0, millisecond: 0 })
          .toJSDate();

        return startJS >= segmentStart && endJS <= segmentEnd;
      });
    });

    if (!isInsideTimeSegments) {
      throw new BadRequestException(
        'Appointment time is outside available hours',
      );
    }

    const overlapping = await this.appointmentRepo.findOne({
      where: {
        calendar: { id: calendarId },
        start: LessThan(endJS),
        end: MoreThan(startJS),
      },
    });

    if (overlapping) {
      throw new BadRequestException('Time slot is already booked');
    }

    await this.checkExternalConflicts(calendar, startJS, endJS);

    const appointment = this.appointmentRepo.create({
      calendar,
      start: startJS,
      end: endJS,
      formSubmission: dto.formSubmissionId
        ? { id: dto.formSubmissionId }
        : undefined,
      status,
    });

    const savedAppointment = await this.appointmentRepo.save(appointment);

    if (requiresConfirmation) {
      const confirmationToken = this.confirmationTokenRepo.create({
        appointment: savedAppointment,
        token: this.generateSecureToken(),
        expiresAt: new Date(
          Date.now() +
            AppointmentsService.CONFIRMATION_EXPIRY_HOURS * 60 * 60 * 1000,
        ),
      });
      await this.confirmationTokenRepo.save(confirmationToken);
    }

    const cancellationToken = this.cancellationTokenRepo.create({
      appointment: savedAppointment,
      token: this.generateSecureToken(),
    });
    await this.cancellationTokenRepo.save(cancellationToken);

    if (dto.metadata) {
      const bookingMetadata = this.bookingMetadataRepo.create({
        appointment: savedAppointment,
        ipAddress: dto.metadata.ip,
        userAgent: dto.metadata.userAgent,
        deviceType: dto.metadata.deviceType,
        source: dto.metadata.source,
        referrer: dto.metadata.referrer,
        utmSource: dto.metadata.utmSource,
        utmMedium: dto.metadata.utmMedium,
        utmCampaign: dto.metadata.utmCampaign,
        locale: dto.metadata.locale,
        timezone: dto.metadata.timezone,
      });
      await this.bookingMetadataRepo.save(bookingMetadata);
    }

    const isConfirmed = status === AppointmentStatus.CONFIRMED;

    await this.emitAppointmentEvent('created', savedAppointment, calendar, {
      externalId: null,
    });

    if (isConfirmed) {
      await this.sendConfirmationEmail(savedAppointment, calendar);
    } else {
      await this.sendPendingConfirmationEmail(savedAppointment, calendar);
    }

    return savedAppointment;
  }

  async list(
    calendarId: string,
    query: PaginateQuery,
  ): Promise<Paginated<Appointment>> {
    const qb = this.appointmentRepo
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.formSubmission', 'formSubmission')
      .where('appointment.calendar_id = :calendarId', { calendarId });

    return paginate(query, qb, {
      sortableColumns: ['start', 'end', 'createdAt', 'updatedAt'],
      searchableColumns: [],
      defaultSortBy: [['start', 'DESC']],
    });
  }

  private async checkExternalConflicts(
    calendar: Calendar,
    start: Date,
    end: Date,
  ): Promise<void> {
    if (!calendar.organization?.id) {
      return;
    }

    try {
      const externalAppointments =
        await this.pluginQueryService.queryData<ExternalAppointment>(
          PluginDataType.APPOINTMENTS,
          {
            calendarId: calendar.id,
            organizationId: calendar.organization.id,
            fromDate: start,
            toDate: end,
          },
        );

      const hasConflict = externalAppointments.some(
        (extAppt) => !(end <= extAppt.start || start >= extAppt.end),
      );

      if (hasConflict) {
        this.logger.warn(
          `External conflict detected for calendar ${calendar.id} in time range ${start.toISOString()} to ${end.toISOString()}`,
        );
        throw new BadRequestException(
          'Appointment conflicts with external calendar events',
        );
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Failed to check external conflicts: ${error.message}`,
        error.stack,
      );
    }
  }

  async confirmAppointment(
    token: string,
    ipAddress?: string,
  ): Promise<Appointment> {
    const confirmationToken = await this.confirmationTokenRepo.findOne({
      where: {
        token,
      },
      relations: [
        'appointment',
        'appointment.calendar',
        'appointment.calendar.organization',
        'appointment.formSubmission',
      ],
    });

    if (!confirmationToken) {
      throw new NotFoundException('Invalid confirmation token');
    }

    if (confirmationToken.appointment.status !== AppointmentStatus.PENDING) {
      throw new BadRequestException('Appointment is not pending confirmation');
    }

    if (confirmationToken.isExpired) {
      throw new BadRequestException('Confirmation token has expired');
    }

    if (confirmationToken.isConfirmed) {
      throw new BadRequestException('Confirmation token has already been used');
    }

    const appointment = confirmationToken.appointment;
    appointment.status = AppointmentStatus.CONFIRMED;

    const savedAppointment = await this.appointmentRepo.save(appointment);

    confirmationToken.isConfirmed = true;
    confirmationToken.confirmedAt = new Date();
    confirmationToken.confirmedIp = ipAddress;
    confirmationToken.confirmationAttempts += 1;
    await this.confirmationTokenRepo.save(confirmationToken);

    await this.emitAppointmentEvent(
      'updated',
      savedAppointment,
      appointment.calendar,
    );

    await this.sendConfirmationEmail(savedAppointment, appointment.calendar);

    return savedAppointment;
  }

  async declineAppointment(token: string): Promise<void> {
    const confirmationToken = await this.confirmationTokenRepo.findOne({
      where: {
        token,
      },
      relations: [
        'appointment',
        'appointment.calendar',
        'appointment.calendar.organization',
        'appointment.formSubmission',
      ],
    });

    if (!confirmationToken) {
      throw new NotFoundException('Invalid confirmation token');
    }

    const appointment = confirmationToken.appointment;

    if (appointment.status !== AppointmentStatus.PENDING) {
      throw new BadRequestException('Appointment is not pending confirmation');
    }

    await this.emitAppointmentEvent(
      'deleted',
      appointment,
      appointment.calendar,
    );

    await this.sendDeclineEmail(appointment);

    await this.appointmentRepo.remove(appointment);
  }

  async getConfirmationStatus(token: string) {
    const confirmationToken = await this.confirmationTokenRepo.findOne({
      where: {
        token,
      },
      relations: ['appointment', 'appointment.calendar'],
    });

    if (!confirmationToken) {
      throw new NotFoundException('Invalid confirmation token');
    }

    const appointment = confirmationToken.appointment;

    if (appointment.status !== AppointmentStatus.PENDING) {
      throw new BadRequestException('Appointment is not pending confirmation');
    }

    return {
      appointment: {
        id: appointment.id,
        start: appointment.start,
        end: appointment.end,
        calendar: {
          id: appointment.calendar.id,
          name: appointment.calendar.name,
        },
        title: await this.getAppointmentTitle(appointment),
      },
      expired: confirmationToken.isExpired,
    };
  }

  private async sendConfirmationEmail(
    appointment: Appointment,
    calendar: Calendar,
  ): Promise<void> {
    try {
      const emailData = await this.buildAppointmentEmailData(
        appointment,
        calendar,
      );

      if (emailData) {
        const cancellationToken = await this.cancellationTokenRepo.findOne({
          where: { appointment: { id: appointment.id } },
          select: ['id', 'token', 'createdAt'],
        });

        if (cancellationToken) {
          const bookedAt = DateTime.fromJSDate(
            appointment.createdAt,
          ).toLocaleString({
            ...DateTime.DATETIME_MED,
            timeZoneName: undefined,
          });

          await this.mailService.sendAppointmentConfirmation(
            { firstName: emailData.firstName, email: emailData.email },
            {
              title: emailData.title,
              date: emailData.date,
              time: emailData.time,
              location: emailData.location,
              bookedAt: bookedAt,
              attendees: emailData.attendees,
            },
            { name: calendar.name },
            appointment.id,
            cancellationToken.token,
            appointment.calendar.id,
            calendar.organization?.id,
          );
        }
      }
    } catch (error) {
      this.logger.error(`Confirmation email failed: ${error.message}`);
    }
  }

  private async sendPendingConfirmationEmail(
    appointment: Appointment,
    calendar: Calendar,
  ): Promise<void> {
    try {
      const emailData = await this.buildAppointmentEmailData(
        appointment,
        calendar,
      );

      if (emailData) {
        const confirmationToken = await this.confirmationTokenRepo.findOne({
          where: { appointment: { id: appointment.id } },
          select: ['id', 'token', 'expiresAt', 'createdAt'],
        });

        if (confirmationToken) {
          const webUrl = process.env.WEB_URL || 'http://localhost:3000';
          const confirmationUrl = `${webUrl}/appointments/confirm/${confirmationToken.token}?action=confirm`;
          const declineUrl = `${webUrl}/appointments/confirm/${confirmationToken.token}?action=decline`;

          await this.mailService.sendAppointmentPendingConfirmation(
            { firstName: emailData.firstName, email: emailData.email },
            {
              title: emailData.title,
              date: emailData.date,
              time: emailData.time,
              location: emailData.location,
            },
            { name: calendar.name },
            confirmationUrl,
            declineUrl,
            confirmationToken.expiresAt,
          );
        }
      }
    } catch (error) {
      this.logger.error(`Pending confirmation email failed: ${error.message}`);
    }
  }

  private async sendDeclineEmail(appointment: Appointment): Promise<void> {
    try {
      const emailData = await this.buildAppointmentEmailData(
        appointment,
        appointment.calendar,
      );
      if (emailData) {
        await this.mailService.sendAppointmentDeclined(
          { firstName: emailData.firstName, email: emailData.email },
          {
            title: emailData.title,
            date: emailData.date,
            time: emailData.time,
            location: emailData.location,
          },
        );
      }
    } catch (error) {
      this.logger.error(`Decline email failed: ${error.message}`);
    }
  }

  private generateSecureToken(): string {
    return crypto
      .randomBytes(AppointmentsService.CONFIRMATION_TOKEN_BYTES)
      .toString('hex');
  }

  private async getAppointmentTitle(appointment: Appointment): Promise<string> {
    if (appointment.formSubmission?.id) {
      try {
        const formSubmission = await this.formSubmissionService.findById(
          appointment.formSubmission.id,
        );
        if (formSubmission) {
          return this.formSubmissionService.generateAppointmentTitle(
            formSubmission,
            appointment.calendar.name,
          );
        }
      } catch (error) {
        this.logger.warn(
          `Failed to load form submission for title: ${error.message}`,
        );
      }
    }
    return 'Appointment';
  }

  private async buildAppointmentSyncData(
    formSubmissionId: string | undefined,
    calendarName: string,
  ): Promise<{
    title: string;
    organizerEmail: string;
    attendees: Array<{
      email: string;
      name: string;
      type: 'required' | 'optional' | 'resource';
    }>;
    location: string;
    phone?: string;
    notes?: string;
    appointmentType?: string;
    firstName?: string;
    lastName?: string;
  }> {
    const defaults = {
      title: 'Appointment',
      organizerEmail: '',
      attendees: [] as Array<{
        email: string;
        name: string;
        type: 'required' | 'optional' | 'resource';
      }>,
      location: '',
      phone: undefined as string | undefined,
      notes: undefined as string | undefined,
      appointmentType: undefined as string | undefined,
      firstName: undefined as string | undefined,
      lastName: undefined as string | undefined,
    };

    if (!formSubmissionId) {
      return defaults;
    }

    try {
      const formSubmission =
        await this.formSubmissionService.findById(formSubmissionId);
      if (!formSubmission) {
        return defaults;
      }

      const extractedData =
        this.formSubmissionService.extractAppointmentData(formSubmission);
      const title = this.formSubmissionService.generateAppointmentTitle(
        formSubmission,
        calendarName,
      );

      const attendees: Array<{
        email: string;
        name: string;
        type: 'required' | 'optional' | 'resource';
      }> = [];
      if (extractedData.email) {
        attendees.push({
          email: extractedData.email,
          name:
            `${extractedData.firstName || ''} ${extractedData.lastName || ''}`.trim() ||
            'Attendee',
          type: 'required' as const,
        });
      }

      return {
        title,
        organizerEmail: '',
        attendees,
        location: extractedData.location || '',
        phone: extractedData.phone || undefined,
        notes: extractedData.notes || extractedData.message || undefined,
        appointmentType: extractedData.appointmentType || undefined,
        firstName: extractedData.firstName || undefined,
        lastName: extractedData.lastName || undefined,
      };
    } catch (error) {
      this.logger.warn(
        `Failed to load form submission ${formSubmissionId}: ${error.message}`,
      );
      return defaults;
    }
  }

  async checkForConflicts(
    calendarId: string,
    start: Date,
    end: Date,
    excludeAppointmentId?: string,
  ): Promise<boolean> {
    const query = this.appointmentRepo
      .createQueryBuilder('appointment')
      .innerJoin('appointment.calendar', 'calendar')
      .where('calendar.id = :calendarId', { calendarId })
      .andWhere('appointment.status != :cancelled', {
        cancelled: AppointmentStatus.CANCELLED,
      })
      .andWhere('((appointment.start < :end AND appointment.end > :start))', {
        start,
        end,
      });

    if (excludeAppointmentId) {
      query.andWhere('appointment.id != :excludeId', {
        excludeId: excludeAppointmentId,
      });
    }

    const count = await query.getCount();
    return count > 0;
  }

  async getAppointmentForCancellation(
    appointmentId: string,
    cancellationToken?: string,
    userId?: string,
  ) {
    const appointment = await this.appointmentRepo.findOne({
      where: { id: appointmentId },
      relations: ['calendar', 'calendar.organization', 'formSubmission'],
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    if (cancellationToken) {
      const tokenEntity = await this.cancellationTokenRepo.findOne({
        where: {
          token: cancellationToken,
          appointment: { id: appointmentId },
        },
      });

      if (!tokenEntity) {
        throw new BadRequestException('Invalid cancellation token');
      }
    } else if (userId) {
      await this.validateUserAccessToAppointment(userId, appointment);
    } else {
      throw new ForbiddenException(
        'Either cancellation token or user authentication is required',
      );
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      return {
        appointment: null,
        alreadyCancelled: true,
        message: 'This appointment has already been cancelled',
      };
    }

    return {
      appointment: {
        id: appointment.id,
        title:
          appointment.formSubmission?.data?.['appointmentTitle'] ||
          'Appointment',
        start: appointment.start,
        end: appointment.end,
        status: appointment.status,
        calendar: appointment.calendar
          ? { name: appointment.calendar.name }
          : undefined,
      },
      alreadyCancelled: false,
    };
  }

  async cancelAppointment(
    appointmentId: string,
    cancellationToken?: string,
    cancellationReason?: string,
    userId?: string,
  ): Promise<void> {
    const appointment = await this.appointmentRepo.findOne({
      where: { id: appointmentId },
      relations: ['calendar', 'calendar.organization', 'formSubmission'],
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Appointment is already cancelled');
    }

    let tokenEntity: AppointmentCancellationToken | null = null;
    const cancelledByUser = !!userId;

    if (cancellationToken) {
      tokenEntity = await this.cancellationTokenRepo.findOne({
        where: {
          token: cancellationToken,
          appointment: { id: appointmentId },
        },
      });

      if (!tokenEntity) {
        throw new BadRequestException('Invalid cancellation token');
      }
    } else if (userId) {
      await this.validateUserAccessToAppointment(userId, appointment);

      tokenEntity = await this.cancellationTokenRepo.findOne({
        where: { appointment: { id: appointmentId } },
      });
    } else {
      throw new ForbiddenException(
        'Either cancellation token or user authentication is required',
      );
    }

    appointment.status = AppointmentStatus.CANCELLED;
    await this.appointmentRepo.save(appointment);

    if (tokenEntity) {
      tokenEntity.isCancelled = true;
      tokenEntity.cancelledAt = new Date();
      tokenEntity.cancelledByUser = cancelledByUser;
      tokenEntity.cancellationReason = cancellationReason;
      await this.cancellationTokenRepo.save(tokenEntity);
    }

    await this.emitAppointmentEvent(
      'deleted',
      appointment,
      appointment.calendar,
    );

    try {
      const emailData = await this.buildAppointmentEmailData(
        appointment,
        appointment.calendar,
      );
      if (emailData) {
        await this.mailService.sendAppointmentCancellation(
          { firstName: emailData.firstName, email: emailData.email },
          {
            title: emailData.title,
            date: emailData.date,
            time: emailData.time,
          },
          {
            name: appointment.calendar.name,
            slug: appointment.calendar.slug,
            organizationSlug: appointment.calendar.organization?.slug,
          },
          cancellationReason,
          appointment.id,
          appointment.calendar.id,
          appointment.calendar.organization?.id,
        );
      }
    } catch (error) {
      this.logger.error(`Cancellation email failed: ${error.message}`);
    }
  }

  private async validateUserAccessToAppointment(
    userId: string,
    appointment: Appointment,
  ): Promise<void> {
    const membership = await this.membershipRepo.findOne({
      where: {
        user: { id: userId },
        organization: { id: appointment.calendar.organization.id },
      },
      relations: ['user', 'organization'],
    });

    if (!membership) {
      throw new ForbiddenException(
        'No membership found for this calendar organization',
      );
    }

    const contributor = await this.contributorRepo.findOne({
      where: {
        calendar: { id: appointment.calendar.id },
        membership: { id: membership.id },
      },
    });

    if (!contributor) {
      throw new ForbiddenException(
        'User is not a contributor of this calendar',
      );
    }
  }

  private async getAppointmentExternalId(
    appointmentId: string,
    pluginName: string = 'kerio-exchange',
  ): Promise<string | null> {
    const syncs =
      await this.appointmentSyncService.getAllSyncsForAppointment(
        appointmentId,
      );
    return syncs.find((s) => s.pluginName === pluginName)?.externalId || null;
  }

  private async emitAppointmentEvent(
    eventType: 'created' | 'updated' | 'deleted',
    appointment: Appointment,
    calendar: Calendar,
    additionalData?: Record<string, any>,
  ): Promise<void> {
    try {
      const syncData = await this.buildAppointmentSyncData(
        appointment.formSubmission?.id,
        calendar.name,
      );

      const externalId =
        additionalData?.externalId ??
        (await this.getAppointmentExternalId(appointment.id));

      this.eventEmitter.emit(`appointment.${eventType}`, {
        event: `appointment.${eventType}`,
        id: appointment.id,
        calendarId: calendar.id,
        organizationId: calendar.organization?.id,
        title: syncData.title,
        startTime: appointment.start,
        endTime: appointment.end,
        location: syncData.location,
        confirmed: appointment.status === AppointmentStatus.CONFIRMED,
        externalId,
        attendees: syncData.attendees,
        phone: syncData.phone,
        notes: syncData.notes,
        appointmentType: syncData.appointmentType,
        firstName: syncData.firstName,
        lastName: syncData.lastName,
        ...additionalData,
      });

      this.logger.info(
        `Emitted appointment.${eventType} event for appointment ${appointment.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to emit appointment.${eventType} event: ${error.message}`,
      );
    }
  }

  private async buildAppointmentEmailData(
    appointment: Appointment,
    calendar: Calendar,
  ): Promise<{
    email: string;
    firstName?: string;
    title: string;
    date: string;
    time: string;
    location?: string;
    attendees?: Array<{ name: string; email: string; initials: string }>;
  } | null> {
    if (!appointment.formSubmission?.id) {
      return null;
    }

    try {
      const formSubmission = await this.formSubmissionService.findById(
        appointment.formSubmission.id,
      );

      if (!formSubmission) {
        return null;
      }

      const extractedData =
        this.formSubmissionService.extractAppointmentData(formSubmission);

      if (!extractedData.email) {
        this.logger.warn(
          `No email found in form submission ${formSubmission.id}`,
        );
        return null;
      }

      const title = this.formSubmissionService.generateAppointmentTitle(
        formSubmission,
        calendar.name,
      );

      const startDate = DateTime.fromJSDate(appointment.start);
      const endDate = DateTime.fromJSDate(appointment.end);

      const attendees: Array<{
        name: string;
        email: string;
        initials: string;
      }> = [];

      if (
        extractedData.firstName ||
        extractedData.lastName ||
        extractedData.email
      ) {
        let name = '';
        if (extractedData.firstName || extractedData.lastName) {
          name =
            `${extractedData.firstName || ''} ${extractedData.lastName || ''}`.trim();
        } else if (extractedData.email) {
          name = extractedData.email.split('@')[0];
        }

        let initials = '';
        if (extractedData.firstName && extractedData.lastName) {
          initials =
            `${extractedData.firstName.charAt(0)}${extractedData.lastName.charAt(0)}`.toUpperCase();
        } else if (extractedData.firstName) {
          initials = extractedData.firstName.substring(0, 2).toUpperCase();
        } else if (extractedData.lastName) {
          initials = extractedData.lastName.substring(0, 2).toUpperCase();
        } else if (extractedData.email) {
          initials = extractedData.email.substring(0, 2).toUpperCase();
        }

        attendees.push({
          name,
          email: extractedData.email || '',
          initials,
        });
      }

      return {
        email: extractedData.email,
        firstName: extractedData.firstName,
        title,
        date: startDate.toLocaleString(DateTime.DATE_FULL),
        time: `${startDate.toLocaleString(DateTime.TIME_SIMPLE)} - ${endDate.toLocaleString(DateTime.TIME_SIMPLE)}`,
        location: extractedData.location,
        attendees,
      };
    } catch (error) {
      this.logger.error(`Failed to build email data: ${error.message}`);
      return null;
    }
  }
}
