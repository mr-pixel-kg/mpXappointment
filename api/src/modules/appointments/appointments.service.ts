import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';
import { Appointment, AppointmentStatus } from './entities/appointment.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { rrulestr, RRule } from 'rrule';
import { DateTime } from 'luxon';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { PluginManager } from '@/plugins/services/plugin-manager.service';
import { AppointmentSyncDto } from '@/plugins/dto/appointment-sync.dto';
import { CalendarPluginConfigService } from '@/plugins/services/calendar-plugin-config.service';
import { ConflictResolution } from '@/plugins/interfaces/plugin.interface';
import * as crypto from 'crypto';
import { MailService } from '@/mail/mail.service';
import { FormSubmissionService } from '@/modules/forms/services/form-submission.service';

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);

  private static readonly CONFIRMATION_TOKEN_BYTES = 32;
  private static readonly CONFIRMATION_EXPIRY_HOURS = 24;

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,

    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,

    @InjectRepository(TimeSegment)
    private readonly timeSegmentRepo: Repository<TimeSegment>,

    @InjectRepository(Contributor)
    private readonly contributorRepo: Repository<Contributor>,

    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,

    private readonly pluginManager: PluginManager,
    private readonly calendarPluginConfigService: CalendarPluginConfigService,
    private readonly mailService: MailService,
    private readonly formSubmissionService: FormSubmissionService,
  ) {}

  async create(calendarId: string, dto: CreateAppointmentDto) {
    const calendar = await this.calendarRepo.findOne({
      where: { id: calendarId },
      relations: [
        'icon',
        'icon.calendar',
        'icon.calendar.organization',
        'organization',
      ],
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

    let confirmationToken: string | undefined;
    let confirmationExpiresAt: Date | undefined;

    if (requiresConfirmation) {
      confirmationToken = this.generateConfirmationToken();
      confirmationExpiresAt = new Date(
        Date.now() +
          AppointmentsService.CONFIRMATION_EXPIRY_HOURS * 60 * 60 * 1000,
      );
    }

    // TODO - Unify or split into separate cancellation token generator
    const cancellationToken = this.generateConfirmationToken();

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

    await this.checkExternalConflicts(calendarId, startJS, endJS);

    const appointment = this.appointmentRepo.create({
      calendar,
      start: startJS,
      end: endJS,
      formSubmission: dto.formSubmissionId
        ? { id: dto.formSubmissionId }
        : undefined,
      status,
      confirmationToken,
      confirmationExpiresAt,
      cancellationToken,
    });

    const savedAppointment = await this.appointmentRepo.save(appointment);

    const isConfirmed = status === AppointmentStatus.CONFIRMED;
    await this.syncAppointmentWithPlugins(
      savedAppointment,
      calendar,
      isConfirmed,
    );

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

  private async syncAppointmentWithPlugins(
    appointment: Appointment,
    calendar: Calendar,
    confirmed: boolean = false,
  ): Promise<void> {
    this.logger.debug(
      `[Plugin Sync] Starting initial plugin sync for appointment ${appointment.id}, confirmed: ${confirmed}`,
    );

    const organizationId = calendar.organization?.id;
    if (!organizationId) {
      this.logger.warn(
        `[Plugin Sync] No organization found for appointment ${appointment.id}, skipping plugin sync`,
      );
      return;
    }

    this.logger.debug(
      `[Plugin Sync] Organization ID: ${organizationId}, Calendar ID: ${calendar.id}`,
    );

    const { title, description, organizerEmail, attendees, location } =
      await this.buildAppointmentSyncData(
        appointment.formSubmission?.id,
        calendar.name,
      );

    this.logger.debug(
      `[Plugin Sync] Built appointment data - title: "${title}", attendees: ${attendees.length}`,
    );

    const appointmentSyncDto: AppointmentSyncDto = {
      id: appointment.id,
      title,
      description,
      startTime: appointment.start,
      endTime: appointment.end,
      organizerEmail,
      organizationId,
      attendees,
      confirmed,
      location,
      showAs: confirmed ? 'busy' : 'tentative',
      formSubmissionId: appointment.formSubmission?.id,
      metadata: {
        calendarId: calendar.id,
        calendarName: calendar.name,
      },
    };

    this.logger.debug(
      `[Plugin Sync] Created AppointmentSyncDto - id: ${appointmentSyncDto.id}, confirmed: ${appointmentSyncDto.confirmed}, showAs: ${appointmentSyncDto.showAs}, title: "${appointmentSyncDto.title}"`,
    );

    try {
      this.logger.debug(
        `[Plugin Sync] Calling plugin manager to CREATE appointment ${appointment.id}`,
      );
      const syncResults = await this.pluginManager.createAppointment(
        organizationId,
        appointmentSyncDto,
        calendar.id,
      );

      this.logger.debug(
        `[Plugin Sync] Plugin manager returned ${syncResults.length} create result(s): ${JSON.stringify(syncResults.map((r) => ({ success: r.success, message: r.message })))}`,
      );

      syncResults.forEach((result) => {
        if (!result.success) {
          this.logger.error(
            `[Plugin Sync] Plugin sync failed for ${appointment.id}: ${result.errors?.join(', ')}`,
          );
        } else {
          this.logger.debug(
            `[Plugin Sync] Plugin sync succeeded for ${appointment.id}: ${result.message}`,
          );
        }
      });
    } catch (error) {
      this.logger.error(
        `[Plugin Sync] Plugin sync error for ${appointment.id}: ${error.message}`,
      );
    }
  }

  private async checkExternalConflicts(
    calendarId: string,
    startJS: Date,
    endJS: Date,
  ): Promise<void> {
    try {
      const pluginConfigs =
        await this.calendarPluginConfigService.findByCalendar(calendarId);
      const conflictCheckConfigs = pluginConfigs.filter(
        (config) =>
          config.enabled &&
          config.settings.conflictResolution === ConflictResolution.ERROR,
      );

      if (conflictCheckConfigs.length === 0) {
        return;
      }

      for (const config of conflictCheckConfigs) {
        try {
          const calendar = await this.calendarRepo.findOne({
            where: { id: calendarId },
            relations: ['organization'],
          });

          if (!calendar?.organization?.id) {
            continue;
          }

          const fetchResults = await this.pluginManager.fetchAppointments(
            calendar.organization.id,
            startJS,
            endJS,
            config.pluginName,
            calendar.id,
          );

          const pluginResult = fetchResults.find(
            (result) => result.pluginName === config.pluginName,
          );

          const externalAppointments = pluginResult?.appointments || [];

          const hasConflict = externalAppointments.some((extApp) => {
            const extStart = new Date(extApp.startTime);
            const extEnd = new Date(extApp.endTime);
            return !(endJS <= extStart || startJS >= extEnd);
          });

          if (hasConflict) {
            this.logger.warn(
              `Appointment conflicts with external calendar (${config.pluginName}). Please choose a different time slot.`,
            );
          }
        } catch (error) {
          this.logger.warn(
            `Failed to check conflicts with plugin ${config.pluginName}: ${error.message}`,
          );
        }
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Error during external conflict check: ${error.message}`,
      );
    }
  }

  async confirmAppointment(token: string): Promise<Appointment> {
    const appointment = await this.appointmentRepo.findOne({
      where: {
        confirmationToken: token,
        status: AppointmentStatus.PENDING,
        confirmationExpiresAt: MoreThan(new Date()),
      },
      relations: ['calendar', 'calendar.organization', 'formSubmission'],
    });

    if (!appointment) {
      throw new NotFoundException('Invalid or expired confirmation token');
    }

    appointment.status = AppointmentStatus.CONFIRMED;
    appointment.confirmationToken = undefined;
    appointment.confirmationExpiresAt = undefined;

    const savedAppointment = await this.appointmentRepo.save(appointment);

    await this.updatePluginAppointmentStatus(savedAppointment, true);
    await this.sendConfirmationEmail(savedAppointment, appointment.calendar);

    return savedAppointment;
  }

  async declineAppointment(token: string): Promise<void> {
    const appointment = await this.appointmentRepo.findOne({
      where: {
        confirmationToken: token,
        status: AppointmentStatus.PENDING,
      },
      relations: ['calendar', 'calendar.organization', 'formSubmission'],
    });

    if (!appointment) {
      throw new NotFoundException('Invalid confirmation token');
    }

    await this.deleteFromPlugins(appointment);
    await this.appointmentRepo.remove(appointment);
    await this.sendDeclineEmail(appointment);
  }

  async getConfirmationStatus(token: string) {
    const appointment = await this.appointmentRepo.findOne({
      where: {
        confirmationToken: token,
        status: AppointmentStatus.PENDING,
      },
      relations: ['calendar'],
    });

    if (!appointment) {
      throw new NotFoundException('Invalid confirmation token');
    }

    const isExpired =
      appointment.confirmationExpiresAt &&
      new Date() > appointment.confirmationExpiresAt;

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
      expired: isExpired,
    };
  }

  private async updatePluginAppointmentStatus(
    appointment: Appointment,
    confirmed: boolean,
  ): Promise<void> {
    this.logger.debug(
      `[Plugin Update] Starting plugin status update for appointment ${appointment.id}, confirmed: ${confirmed}`,
    );

    const organizationId = appointment.calendar.organization?.id;
    if (!organizationId) {
      this.logger.warn(
        `[Plugin Update] No organization ID found for appointment ${appointment.id}, skipping plugin update`,
      );
      return;
    }

    this.logger.debug(
      `[Plugin Update] Organization ID: ${organizationId}, Calendar ID: ${appointment.calendar.id}`,
    );

    const { title, description, organizerEmail, attendees, location } =
      await this.buildAppointmentSyncData(
        appointment.formSubmission?.id,
        appointment.calendar.name,
      );

    this.logger.debug(
      `[Plugin Update] Built appointment data - title: "${title}", attendees: ${attendees.length}`,
    );

    const appointmentSyncDto: AppointmentSyncDto = {
      id: appointment.id,
      title,
      description,
      startTime: appointment.start,
      endTime: appointment.end,
      organizerEmail,
      organizationId,
      attendees,
      confirmed,
      location,
      showAs: confirmed ? 'busy' : 'tentative',
      formSubmissionId: appointment.formSubmission?.id,
      metadata: {
        calendarId: appointment.calendar.id,
        calendarName: appointment.calendar.name,
      },
    };

    this.logger.debug(
      `[Plugin Update] Created AppointmentSyncDto - id: ${appointmentSyncDto.id}, confirmed: ${appointmentSyncDto.confirmed}, showAs: ${appointmentSyncDto.showAs}, title: "${appointmentSyncDto.title}"`,
    );

    try {
      this.logger.debug(
        `[Plugin Update] Calling plugin manager to update appointment ${appointment.id}`,
      );
      const results = await this.pluginManager.updateAppointment(
        organizationId,
        appointment.id,
        appointmentSyncDto,
        appointment.calendar.id,
      );
      this.logger.debug(
        `[Plugin Update] Plugin manager returned ${results.length} result(s): ${JSON.stringify(results.map((r) => ({ success: r.success, message: r.message })))}`,
      );
    } catch (error) {
      this.logger.error(
        `[Plugin Update] Plugin update failed: ${error.message}`,
      );
    }
  }

  private async deleteFromPlugins(appointment: Appointment): Promise<void> {
    const organizationId = appointment.calendar.organization?.id;
    if (!organizationId) return;

    try {
      await this.pluginManager.deleteAppointment(
        organizationId,
        appointment.id,
        appointment.calendar.id,
      );
    } catch (error) {
      this.logger.error(`Plugin deletion failed: ${error.message}`);
    }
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
          appointment.cancellationToken,
          appointment.calendar.id,
          calendar.organization?.id,
        );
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
      if (emailData && appointment.confirmationToken) {
        const webUrl = process.env.WEB_URL || 'http://localhost:3000';
        const confirmationUrl = `${webUrl}/appointments/confirm/${appointment.confirmationToken}`;
        const declineUrl = `${webUrl}/appointments/decline/${appointment.confirmationToken}`;

        await this.mailService.sendAppointmentPendingConfirmation(
          { firstName: emailData.firstName, email: emailData.email },
          {
            title: emailData.title,
            date: emailData.date,
            time: emailData.time,
            location: emailData.location,
            description: emailData.description,
          },
          confirmationUrl,
          declineUrl,
          appointment.confirmationExpiresAt || new Date(),
        );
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
            description: emailData.description,
          },
        );
      }
    } catch (error) {
      this.logger.error(`Decline email failed: ${error.message}`);
    }
  }

  private generateConfirmationToken(): string {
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
    description: string;
    organizerEmail: string;
    attendees: Array<{
      email: string;
      name: string;
      type: 'required' | 'optional' | 'resource';
    }>;
    location: string;
  }> {
    const defaults = {
      title: 'Appointment',
      description: 'No details provided',
      organizerEmail: '',
      attendees: [],
      location: '',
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
      const description =
        this.formSubmissionService.generateAppointmentDescription(
          formSubmission,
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
        description,
        organizerEmail: '',
        attendees,
        location: extractedData.location || '',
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
      if (appointment.cancellationToken !== cancellationToken) {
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

    if (cancellationToken) {
      if (appointment.cancellationToken !== cancellationToken) {
        throw new BadRequestException('Invalid cancellation token');
      }
    } else if (userId) {
      await this.validateUserAccessToAppointment(userId, appointment);
    } else {
      throw new ForbiddenException(
        'Either cancellation token or user authentication is required',
      );
    }

    appointment.status = AppointmentStatus.CANCELLED;
    appointment.cancellationReason = cancellationReason;

    await this.appointmentRepo.save(appointment);

    await this.deleteFromPlugins(appointment);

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
    description?: string;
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
      const description =
        this.formSubmissionService.generateAppointmentDescription(
          formSubmission,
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
        description,
        attendees,
      };
    } catch (error) {
      this.logger.error(`Failed to build email data: ${error.message}`);
      return null;
    }
  }
}
