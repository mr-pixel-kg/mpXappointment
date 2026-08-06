import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { paginate } from 'nestjs-typeorm-paginate';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { AppConfig } from '../../config/app.config';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { BookingInstance } from '../booking-registry/entities/booking-instance.entity';
import { CalendarAvailabilityService } from '../calendar-availability/calendar-availability.service';
import { CalendarMembersService } from '../calendars/calendar-members.service';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { resolveSchedulingPolicy } from '../calendars/utils/resolve-scheduling-policy';
import { FormSubmission } from '../forms/entities/form-submission.entity';
import { SubmissionStatus } from '../forms/enums/submission-status.enum';
import type { AppointmentEmailData, AttendeeEmailData } from '../mail/interfaces/mail.interface';
import { MailService } from '../mail/mail.service';
import { generateIcsAttachment } from '../mail/utils/ics.util';
import type { IcsEventStatus } from '../mail/utils/ics.util';
import { PluginEventType } from '../plugins/constants/plugin.constants';
import type { AppointmentEventData } from '../plugins/infrastructure/interfaces/event-handler.interface';
import { MeetingLinkService } from '../plugins/infrastructure/services/meeting-link.service';
import { PluginInvokerService } from '../plugins/infrastructure/services/plugin-invoker.service';
import { Appointment, AttendeeInfo } from './entities/appointment.entity';
import { AppointmentCancellationToken } from './entities/appointment-cancellation-token.entity';
import { AppointmentConfirmationToken } from './entities/appointment-confirmation-token.entity';
import { AppointmentStatus } from './enums/appointment-status.enum';
import { AppointmentTimeKind } from './enums/appointment-time-kind.enum';
import { allDayIntervalFromInstants, resolveAppointmentAllDay } from './utils/all-day-interval';

export interface CreateAppointmentResult {
  appointment: Appointment | null;
  message: string;
  confirmationToken?: string;
  cancellationToken?: string;
}

export interface AppointmentQueryDto {
  page?: number;
  limit?: number;
  status?: AppointmentStatus;
  startDate?: string;
  endDate?: string;
}

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);
  private readonly CONFIRMATION_TOKEN_EXPIRY_HOURS = 24;
  private readonly CANCELLATION_TOKEN_EXPIRY_DAYS = 30;
  private readonly appConfig: AppConfig;

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    @InjectRepository(AppointmentConfirmationToken)
    private readonly confirmationTokenRepository: Repository<AppointmentConfirmationToken>,
    @InjectRepository(AppointmentCancellationToken)
    private readonly cancellationTokenRepository: Repository<AppointmentCancellationToken>,
    @InjectRepository(FormSubmission)
    private readonly submissionRepository: Repository<FormSubmission>,
    @InjectRepository(BookingInstance)
    private readonly bookingInstanceRepository: Repository<BookingInstance>,
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
    private readonly pluginInvoker: PluginInvokerService,
    private readonly meetingLinkService: MeetingLinkService,
    private readonly availabilityService: CalendarAvailabilityService,
    private readonly mailService: MailService,
    private readonly calendarMembersService: CalendarMembersService,
    private readonly configService: ConfigService,
  ) {
    this.appConfig = this.configService.getOrThrow<AppConfig>('app');
  }

  private generateSecureToken(): string {
    return randomBytes(32).toString('hex');
  }

  private buildTimeKindFields(
    allDay: boolean | undefined,
    start: Date,
    end: Date,
    timezone: string,
  ): Pick<Appointment, 'timeKind' | 'startDate' | 'endDate'> {
    if (!allDay) {
      return {
        timeKind: AppointmentTimeKind.TIMED,
        startDate: null,
        endDate: null,
      };
    }

    const interval = allDayIntervalFromInstants(start, end, timezone);

    return {
      timeKind: AppointmentTimeKind.ALL_DAY,
      startDate: interval.startDate,
      endDate: interval.endDate,
    };
  }

  private getBookingBaseUrl(appointment: Appointment): string {
    return (
      appointment.bookingInstance?.baseUrl ||
      this.appConfig.API_DASHBOARD_URL ||
      'http://localhost:5173'
    );
  }

  private getDashboardBaseUrl(): string {
    return this.appConfig.API_DASHBOARD_URL || 'http://localhost:5173';
  }

  private getTemplateContext(
    appointment: Appointment,
  ): { organizationId: string; formId?: string } | undefined {
    const orgId = appointment.calendar?.organization?.id;
    if (!orgId) return undefined;
    const formId = appointment.formSubmission?.calendarForm?.form?.id;
    return { organizationId: orgId, formId };
  }

  private getDashboardCalendarUrl(calendar: {
    slug: string;
    organization: { slug: string };
  }): string {
    const base = this.getDashboardBaseUrl();
    return `${base}/organizations/${calendar.organization.slug}/calendars/${calendar.slug}/appointments`;
  }

  async checkConflicts(
    calendarId: string,
    start: Date,
    end: Date,
    excludeId?: string,
  ): Promise<boolean> {
    const queryBuilder = this.appointmentRepository
      .createQueryBuilder('appointment')
      .where('appointment.calendarId = :calendarId', { calendarId })
      .andWhere('appointment.status != :cancelled', {
        cancelled: AppointmentStatus.CANCELLED,
      })
      .andWhere('appointment.start < :end', { end })
      .andWhere('appointment.end > :start', { start });

    if (excludeId) {
      queryBuilder.andWhere('appointment.id != :excludeId', { excludeId });
    }

    const count = await queryBuilder.getCount();
    return count > 0;
  }

  async createFromSubmission(
    calendarForm: CalendarForm,
    submission: FormSubmission,
    bookingInstanceId?: string,
  ): Promise<CreateAppointmentResult> {
    const calendar = calendarForm.calendar;
    const extractedFields = submission.extractedFields;

    if (!extractedFields?.startTime || !extractedFields?.endTime) {
      submission.status = SubmissionStatus.FAILED;
      await this.submissionRepository.save(submission);

      throw new BadRequestException('Submission missing required start/end time fields');
    }

    const start = new Date(extractedFields.startTime);
    const end = new Date(extractedFields.endTime);

    const policy = resolveSchedulingPolicy(calendar, calendarForm);

    const availabilityOptions = {
      calendarId: calendar.id,
      organizationId: calendar.organization.id,
      timezone: calendar.timezone,
      start,
      end,
      policy,
    };

    const isSpan = this.availabilityService.isMultiDaySpan(start, end, calendar.timezone);

    const availabilityResult = isSpan
      ? await this.availabilityService.isSpanAvailable(availabilityOptions)
      : await this.availabilityService.isSlotAvailable(availabilityOptions);

    if (!availabilityResult.available) {
      submission.status = SubmissionStatus.FAILED;
      await this.submissionRepository.save(submission);

      switch (availabilityResult.reason) {
        case 'outside_schedule':
          throw new BadRequestException('Selected time is outside calendar availability hours');
        case 'blocked_by_override':
          throw new BadRequestException('Selected time is blocked by a calendar override');
        case 'existing_appointment':
          throw new ConflictException('Time slot is already booked');
        case 'external_conflict':
          throw new ConflictException('Time slot is blocked by an external calendar event');
        case 'external_check_failed':
          throw new ServiceUnavailableException(
            'Could not verify external calendar availability, please try again',
          );
        case 'outside_booking_window':
          throw new BadRequestException(
            'Selected time is outside the allowed booking window (lead time or horizon)',
          );
        default:
          throw new BadRequestException('Selected time is not available');
      }
    }

    let isAllDay = false;
    if (isSpan) {
      try {
        isAllDay = await this.availabilityService.isFullDaySpan(availabilityOptions);
      } catch (error) {
        submission.status = SubmissionStatus.FAILED;
        await this.submissionRepository.save(submission);

        this.logger.error(
          `Could not determine all-day span because an external calendar check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );

        throw new ServiceUnavailableException(
          'Could not verify external calendar availability, please try again',
        );
      }
    }

    const attendeeInfo: AttendeeInfo = {
      firstName: extractedFields.firstName,
      lastName: extractedFields.lastName,
      email: extractedFields.email,
      phone: extractedFields.phone,
    };

    const status = calendarForm.confirmationRequired
      ? AppointmentStatus.PENDING
      : AppointmentStatus.CONFIRMED;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let bookingInstance: BookingInstance | null = null;
    if (bookingInstanceId) {
      bookingInstance = await this.bookingInstanceRepository.findOne({
        where: { instanceId: bookingInstanceId },
      });
      if (!bookingInstance) {
        this.logger.warn(
          `BookingInstance with instanceId ${bookingInstanceId} not found, proceeding without relation`,
        );
      }
    }

    let savedAppointment: Appointment;
    let confirmationToken: string | undefined;
    let cancellationToken: string;

    try {
      const appointment = queryRunner.manager.create(Appointment, {
        calendar: { id: calendar.id },
        formSubmission: { id: submission.id },
        bookingInstance: bookingInstance ?? undefined,
        start,
        end,
        ...this.buildTimeKindFields(isAllDay, start, end, calendar.timezone),
        status,
        attendeeInfo,
        confirmedAt: status === AppointmentStatus.CONFIRMED ? new Date() : null,
      });

      savedAppointment = await queryRunner.manager.save(Appointment, appointment);

      submission.status = SubmissionStatus.COMPLETED;
      await queryRunner.manager.save(FormSubmission, submission);

      if (status === AppointmentStatus.PENDING) {
        const confToken = queryRunner.manager.create(AppointmentConfirmationToken, {
          appointment: { id: savedAppointment.id },
          token: this.generateSecureToken(),
          expiresAt: new Date(Date.now() + this.CONFIRMATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000),
        });
        const savedConfToken = await queryRunner.manager.save(
          AppointmentConfirmationToken,
          confToken,
        );
        confirmationToken = savedConfToken.token;
      }

      const cancelToken = queryRunner.manager.create(AppointmentCancellationToken, {
        appointment: { id: savedAppointment.id },
        token: this.generateSecureToken(),
        expiresAt: new Date(
          end.getTime() + this.CANCELLATION_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
        ),
      });
      const savedCancelToken = await queryRunner.manager.save(
        AppointmentCancellationToken,
        cancelToken,
      );
      cancellationToken = savedCancelToken.token;

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.debug(
      `Appointment created: ${savedAppointment.id} (${status}) from submission ${submission.id}`,
    );

    this.auditService.log({
      actorType: ActorType.SYSTEM,
      eventType: EventTypes.APPOINTMENT.CREATED,
      resourceType: 'appointment',
      resourceId: savedAppointment.id,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarId: calendar.id,
        submissionId: submission.id,
        appointmentStatus: status,
        start: start.toISOString(),
        end: end.toISOString(),
      },
    });

    savedAppointment.bookingInstance = bookingInstance;
    const bookingBaseUrl = this.getBookingBaseUrl(savedAppointment);

    const cancellationUrl = policy.allowCancellation
      ? `${bookingBaseUrl}/cancel/${cancellationToken}`
      : undefined;

    const pluginEventData: AppointmentEventData = {
      appointment: savedAppointment,
      calendar,
      formSubmission: {
        id: submission.id,
        data: submission.data,
        extractedFields: submission.extractedFields,
        metadata: submission.metadata,
      },
      calendarForm: {
        id: calendarForm.id,
        name: calendarForm.form?.name || calendarForm.slug,
        slotDuration: Math.round((end.getTime() - start.getTime()) / (60 * 1000)),
      },
      organization: {
        id: calendar.organization.id,
        name: calendar.organization.name,
      },
      urls: {
        confirmationUrl: confirmationToken
          ? `${bookingBaseUrl}/confirm/${confirmationToken}`
          : undefined,
        cancellationUrl,
        dashboardUrl: this.getDashboardCalendarUrl(calendar),
      },
    };

    const pluginEventMeta = {
      organizationId: calendar.organization.id,
      calendarId: calendar.id,
      data: pluginEventData,
      actor: { type: 'system' as const },
    };

    const templateContext = {
      organizationId: calendar.organization.id,
      formId: calendarForm.form?.id,
    };

    if (status === AppointmentStatus.CONFIRMED) {
      void (async () => {
        try {
          await this.pluginInvoker.handleEventAndWait<AppointmentEventData>(
            PluginEventType.APPOINTMENT_CREATED,
            pluginEventMeta,
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Unknown error';
          this.logger.error(`Plugin handling failed for appointment created: ${msg}`);
        }

        try {
          const meetingUrl = await this.meetingLinkService.getOnlineMeetingUrl(savedAppointment.id);
          await this.sendAppointmentCreatedEmails(
            savedAppointment,
            calendar,
            attendeeInfo,
            status,
            confirmationToken,
            policy.allowCancellation ? cancellationToken : undefined,
            meetingUrl ?? undefined,
            templateContext,
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Unknown error';
          this.logger.error(`Failed to send appointment created emails: ${msg}`);
        }
      })();
    } else {
      this.pluginInvoker.emit<AppointmentEventData>(
        PluginEventType.APPOINTMENT_CREATED,
        pluginEventMeta,
      );

      this.sendAppointmentCreatedEmails(
        savedAppointment,
        calendar,
        attendeeInfo,
        status,
        confirmationToken,
        policy.allowCancellation ? cancellationToken : undefined,
        undefined,
        templateContext,
      ).catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Failed to send appointment created emails: ${message}`);
      });
    }

    const message =
      status === AppointmentStatus.PENDING
        ? 'Booking submitted. Awaiting confirmation.'
        : 'Booking confirmed.';

    return {
      appointment: savedAppointment,
      message,
      confirmationToken,
      cancellationToken,
    };
  }

  private async sendAppointmentCreatedEmails(
    appointment: Appointment,
    calendar: {
      id: string;
      name: string;
      slug: string;
      timezone: string;
      organization: { slug: string };
    },
    attendeeInfo: AttendeeInfo,
    status: AppointmentStatus,
    confirmationToken?: string,
    cancellationToken?: string,
    onlineMeetingUrl?: string,
    templateContext?: { organizationId: string; formId?: string },
  ): Promise<void> {
    const bookingBaseUrl = this.getBookingBaseUrl(appointment);
    const confirmationUrl = confirmationToken
      ? `${bookingBaseUrl}/confirm/${confirmationToken}`
      : undefined;
    const cancellationUrl = cancellationToken
      ? `${bookingBaseUrl}/cancel/${cancellationToken}`
      : undefined;

    const attendeeEmailData: AttendeeEmailData = {
      firstName: attendeeInfo.firstName,
      lastName: attendeeInfo.lastName,
      email: attendeeInfo.email || '',
      phone: attendeeInfo.phone,
    };

    const appointmentEmailData: AppointmentEmailData = {
      appointmentId: appointment.id,
      calendarName: calendar.name,
      start: appointment.start,
      end: appointment.end,
      allDay: resolveAppointmentAllDay(appointment),
      timezone: calendar.timezone,
      status: status === AppointmentStatus.PENDING ? 'pending' : 'confirmed',
      onlineMeetingUrl,
    };

    const icsStatus: IcsEventStatus =
      status === AppointmentStatus.PENDING ? 'tentative' : 'confirmed';
    const icsAttachment = generateIcsAttachment({
      uid: appointment.id,
      start: appointment.start,
      end: appointment.end,
      allDay: resolveAppointmentAllDay(appointment),
      summary: calendar.name,
      timezone: calendar.timezone,
      status: icsStatus,
      attendee: attendeeInfo.email
        ? {
            name:
              [attendeeInfo.firstName, attendeeInfo.lastName].filter(Boolean).join(' ') ||
              attendeeInfo.email,
            email: attendeeInfo.email,
          }
        : undefined,
      sequence: 0,
      url: onlineMeetingUrl,
      location: onlineMeetingUrl ? 'Online Meeting' : undefined,
    });

    if (attendeeEmailData.email) {
      try {
        await this.mailService.sendAppointmentCreatedEmail(
          attendeeEmailData,
          appointmentEmailData,
          confirmationUrl,
          cancellationUrl,
          icsAttachment,
          templateContext,
        );
        this.logger.debug(`Appointment created email sent to attendee: ${attendeeInfo.email}`);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Failed to send appointment created email to attendee: ${message}`);
      }
    }

    try {
      const owners = await this.calendarMembersService.getCalendarOwners(calendar.id);
      const dashboardUrl = this.getDashboardCalendarUrl(calendar);

      for (const owner of owners) {
        try {
          await this.mailService.sendAppointmentOwnerNotification(
            owner,
            attendeeEmailData,
            appointmentEmailData,
            'created',
            dashboardUrl,
            undefined,
            undefined,
            icsAttachment,
            templateContext,
          );
          this.logger.debug(`Appointment notification sent to owner: ${owner.email}`);
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          this.logger.error(
            `Failed to send appointment notification to owner ${owner.email}: ${message}`,
          );
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Failed to get calendar owners for notification: ${message}`);
    }
  }

  async findById(appointmentId: string): Promise<Appointment> {
    const appointment = await this.appointmentRepository.findOne({
      where: { id: appointmentId },
      relations: [
        'calendar',
        'calendar.organization',
        'formSubmission',
        'formSubmission.calendarForm',
        'formSubmission.calendarForm.form',
        'bookingInstance',
      ],
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    return appointment;
  }

  async findByCalendarPaginated(calendarId: string, query: AppointmentQueryDto) {
    const { page = 1, limit = 20, status, startDate, endDate } = query;

    const queryBuilder = this.appointmentRepository
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.formSubmission', 'submission')
      .where('appointment.calendarId = :calendarId', { calendarId });

    if (status) {
      queryBuilder.andWhere('appointment.status = :status', { status });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('appointment.start < :endDate', {
        endDate: new Date(endDate),
      });
      queryBuilder.andWhere('appointment.end > :startDate', {
        startDate: new Date(startDate),
      });
    } else if (startDate) {
      queryBuilder.andWhere('appointment.end > :startDate', {
        startDate: new Date(startDate),
      });
    } else if (endDate) {
      queryBuilder.andWhere('appointment.start < :endDate', {
        endDate: new Date(endDate),
      });
    }

    queryBuilder.orderBy('appointment.start', 'ASC');

    const result = await paginate<Appointment>(queryBuilder, { page, limit });

    return {
      items: result.items,
      meta: {
        itemCount: result.meta.itemCount,
        totalItems: result.meta.totalItems,
        itemsPerPage: result.meta.itemsPerPage,
        totalPages: result.meta.totalPages,
        currentPage: result.meta.currentPage,
      },
    };
  }

  async confirm(appointmentId: string, userId: string): Promise<Appointment> {
    const appointment = await this.findById(appointmentId);

    if (appointment.status === AppointmentStatus.CONFIRMED) {
      throw new BadRequestException('Appointment is already confirmed');
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Cannot confirm a cancelled appointment');
    }

    appointment.status = AppointmentStatus.CONFIRMED;
    appointment.confirmedAt = new Date();

    const updated = await this.appointmentRepository.save(appointment);
    updated.bookingInstance = appointment.bookingInstance;

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.APPOINTMENT.CONFIRMED,
      resourceType: 'appointment',
      resourceId: appointmentId,
      status: AuditStatus.SUCCESS,
    });

    const bookingBaseUrl = this.getBookingBaseUrl(appointment);
    const formSubmission = appointment.formSubmission;
    const policy = resolveSchedulingPolicy(
      appointment.calendar,
      formSubmission?.calendarForm ?? null,
    );

    const cancelToken = policy.allowCancellation
      ? await this.cancellationTokenRepository.findOne({
          where: { appointment: { id: appointment.id }, isUsed: false },
        })
      : null;

    this.pluginInvoker.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CONFIRMED, {
      organizationId: appointment.calendar.organization.id,
      calendarId: appointment.calendar.id,
      data: {
        appointment: updated,
        calendar: appointment.calendar,
        formSubmission: formSubmission
          ? {
              id: formSubmission.id,
              data: formSubmission.data,
              extractedFields: formSubmission.extractedFields,
              metadata: formSubmission.metadata,
            }
          : undefined,
        organization: {
          id: appointment.calendar.organization.id,
          name: appointment.calendar.organization.name,
        },
        urls: {
          cancellationUrl: cancelToken
            ? `${bookingBaseUrl}/cancel/${cancelToken.token}`
            : undefined,
          dashboardUrl: this.getDashboardCalendarUrl(appointment.calendar),
        },
      },
      actor: { type: 'user', userId },
    });

    this.sendAppointmentConfirmedEmails(updated).catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Failed to send appointment confirmed emails: ${message}`);
    });

    return updated;
  }

  async cancel(appointmentId: string, userId: string, reason?: string): Promise<Appointment> {
    const appointment = await this.findById(appointmentId);

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Appointment is already cancelled');
    }

    appointment.status = AppointmentStatus.CANCELLED;
    appointment.cancelledAt = new Date();
    appointment.cancellationReason = reason || null;

    const updated = await this.appointmentRepository.save(appointment);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.APPOINTMENT.CANCELLED,
      resourceType: 'appointment',
      resourceId: appointmentId,
      status: AuditStatus.SUCCESS,
      metadata: { reason },
    });

    const formSubmission = appointment.formSubmission;

    this.pluginInvoker.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CANCELLED, {
      organizationId: appointment.calendar.organization.id,
      calendarId: appointment.calendar.id,
      data: {
        appointment: updated,
        calendar: appointment.calendar,
        reason,
        formSubmission: formSubmission
          ? {
              id: formSubmission.id,
              data: formSubmission.data,
              extractedFields: formSubmission.extractedFields,
              metadata: formSubmission.metadata,
            }
          : undefined,
        organization: {
          id: appointment.calendar.organization.id,
          name: appointment.calendar.organization.name,
        },
        urls: {
          dashboardUrl: this.getDashboardCalendarUrl(appointment.calendar),
        },
      },
      actor: { type: 'user', userId },
    });

    this.sendAppointmentCancelledEmails(updated, 'admin', reason).catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`Failed to send appointment cancelled emails: ${message}`);
    });

    return updated;
  }

  async confirmByToken(token: string): Promise<Appointment> {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      const lockedToken = await manager.findOne(AppointmentConfirmationToken, {
        where: { token },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lockedToken) {
        throw new NotFoundException('Invalid confirmation token');
      }

      if (lockedToken.isUsed) {
        throw new BadRequestException('Token has already been used');
      }

      if (new Date() > lockedToken.expiresAt) {
        throw new BadRequestException('Confirmation token has expired');
      }

      const tokenWithRelation = await manager.findOne(AppointmentConfirmationToken, {
        where: { id: lockedToken.id },
        relations: ['appointment'],
      });

      const appointment = await manager.findOne(Appointment, {
        where: { id: tokenWithRelation!.appointment.id },
        relations: [
          'calendar',
          'calendar.organization',
          'formSubmission',
          'formSubmission.calendarForm',
          'formSubmission.calendarForm.form',
          'bookingInstance',
        ],
      });

      if (!appointment) {
        throw new NotFoundException('Appointment not found');
      }

      if (appointment.status !== AppointmentStatus.PENDING) {
        throw new BadRequestException(
          `Cannot confirm appointment with status: ${appointment.status}`,
        );
      }

      appointment.status = AppointmentStatus.CONFIRMED;
      appointment.confirmedAt = new Date();
      const updated = await manager.save(Appointment, appointment);
      updated.bookingInstance = appointment.bookingInstance;

      lockedToken.isUsed = true;
      lockedToken.usedAt = new Date();
      await manager.save(AppointmentConfirmationToken, lockedToken);

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.APPOINTMENT.CONFIRMED,
        resourceType: 'appointment',
        resourceId: appointment.id,
        status: AuditStatus.SUCCESS,
        metadata: { via: 'token' },
      });

      const bookingBaseUrl = this.getBookingBaseUrl(appointment);
      const formSubmission = appointment.formSubmission;
      const calendarForm = formSubmission?.calendarForm;
      const slotDuration = Math.round(
        (appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000),
      );

      const policy = resolveSchedulingPolicy(appointment.calendar, calendarForm ?? null);
      const cancelToken = policy.allowCancellation
        ? await manager.findOne(AppointmentCancellationToken, {
            where: { appointment: { id: appointment.id }, isUsed: false },
          })
        : null;

      this.pluginInvoker.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CONFIRMED, {
        organizationId: appointment.calendar.organization.id,
        calendarId: appointment.calendar.id,
        data: {
          appointment: updated,
          calendar: appointment.calendar,
          formSubmission: formSubmission
            ? {
                id: formSubmission.id,
                data: formSubmission.data,
                extractedFields: formSubmission.extractedFields,
                metadata: formSubmission.metadata,
              }
            : undefined,
          calendarForm: calendarForm
            ? {
                id: calendarForm.id,
                name: calendarForm.form?.name || calendarForm.slug,
                slotDuration,
              }
            : undefined,
          organization: {
            id: appointment.calendar.organization.id,
            name: appointment.calendar.organization.name,
          },
          urls: {
            cancellationUrl: cancelToken
              ? `${bookingBaseUrl}/cancel/${cancelToken.token}`
              : undefined,
            dashboardUrl: this.getDashboardCalendarUrl(appointment.calendar),
          },
        },
        actor: { type: 'token' },
      });

      this.sendAppointmentConfirmedEmails(updated).catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Failed to send appointment confirmed emails: ${message}`);
      });

      return updated;
    });
  }

  async cancelByToken(token: string, reason?: string): Promise<void> {
    await this.dataSource.transaction(async (manager: EntityManager) => {
      const lockedToken = await manager.findOne(AppointmentCancellationToken, {
        where: { token },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lockedToken) {
        throw new NotFoundException('Invalid cancellation token');
      }

      if (lockedToken.isUsed) {
        throw new BadRequestException('Token has already been used');
      }

      if (lockedToken.expiresAt && new Date() > lockedToken.expiresAt) {
        throw new BadRequestException('Cancellation token has expired');
      }

      const tokenWithRelation = await manager.findOne(AppointmentCancellationToken, {
        where: { id: lockedToken.id },
        relations: ['appointment'],
      });

      const appointment = await manager.findOne(Appointment, {
        where: { id: tokenWithRelation!.appointment.id },
        relations: [
          'calendar',
          'calendar.organization',
          'formSubmission',
          'formSubmission.calendarForm',
          'formSubmission.calendarForm.form',
          'bookingInstance',
        ],
      });

      if (!appointment) {
        throw new NotFoundException('Appointment not found');
      }

      if (appointment.status === AppointmentStatus.CANCELLED) {
        throw new BadRequestException('Appointment is already cancelled');
      }

      const policy = resolveSchedulingPolicy(
        appointment.calendar,
        appointment.formSubmission?.calendarForm ?? null,
      );

      if (!policy.allowCancellation) {
        throw new ForbiddenException('Self-cancellation is not allowed for this booking');
      }

      if (
        policy.cancellationCutoffMin !== null &&
        appointment.start.getTime() - Date.now() < policy.cancellationCutoffMin * 60_000
      ) {
        throw new BadRequestException('Cancellation window has closed');
      }

      appointment.status = AppointmentStatus.CANCELLED;
      appointment.cancelledAt = new Date();
      appointment.cancellationReason = reason || null;
      const updated = await manager.save(Appointment, appointment);

      lockedToken.isUsed = true;
      lockedToken.usedAt = new Date();
      lockedToken.reason = reason || null;
      await manager.save(AppointmentCancellationToken, lockedToken);

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.APPOINTMENT.CANCELLED,
        resourceType: 'appointment',
        resourceId: appointment.id,
        status: AuditStatus.SUCCESS,
        metadata: { via: 'token', reason },
      });

      const formSubmission = appointment.formSubmission;
      const calendarForm = formSubmission?.calendarForm;
      const slotDuration = Math.round(
        (appointment.end.getTime() - appointment.start.getTime()) / (60 * 1000),
      );

      this.pluginInvoker.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CANCELLED, {
        organizationId: appointment.calendar.organization.id,
        calendarId: appointment.calendar.id,
        data: {
          appointment: updated,
          calendar: appointment.calendar,
          reason,
          formSubmission: formSubmission
            ? {
                id: formSubmission.id,
                data: formSubmission.data,
                extractedFields: formSubmission.extractedFields,
                metadata: formSubmission.metadata,
              }
            : undefined,
          calendarForm: calendarForm
            ? {
                id: calendarForm.id,
                name: calendarForm.form?.name || calendarForm.slug,
                slotDuration,
              }
            : undefined,
          organization: {
            id: appointment.calendar.organization.id,
            name: appointment.calendar.organization.name,
          },
          urls: {
            dashboardUrl: this.getDashboardCalendarUrl(appointment.calendar),
          },
        },
        actor: { type: 'token' },
      });

      this.sendAppointmentCancelledEmails(updated, 'attendee', reason).catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Failed to send appointment cancelled emails: ${message}`);
      });
    });
  }

  async getByConfirmationToken(token: string): Promise<Appointment> {
    const tokenRecord = await this.confirmationTokenRepository.findOne({
      where: { token },
      relations: ['appointment', 'appointment.calendar'],
    });

    if (!tokenRecord) {
      throw new NotFoundException('Invalid confirmation token');
    }

    return this.findById(tokenRecord.appointment.id);
  }

  async getByCancellationToken(token: string): Promise<Appointment> {
    const tokenRecord = await this.cancellationTokenRepository.findOne({
      where: { token },
      relations: ['appointment', 'appointment.calendar'],
    });

    if (!tokenRecord) {
      throw new NotFoundException('Invalid cancellation token');
    }

    return this.findById(tokenRecord.appointment.id);
  }

  private async sendAppointmentConfirmedEmails(appointment: Appointment): Promise<void> {
    const bookingBaseUrl = this.getBookingBaseUrl(appointment);

    const policy = resolveSchedulingPolicy(
      appointment.calendar,
      appointment.formSubmission?.calendarForm ?? null,
    );

    const cancelToken = policy.allowCancellation
      ? await this.cancellationTokenRepository.findOne({
          where: { appointment: { id: appointment.id }, isUsed: false },
        })
      : null;
    const cancellationUrl = cancelToken
      ? `${bookingBaseUrl}/cancel/${cancelToken.token}`
      : undefined;

    const onlineMeetingUrl =
      (await this.meetingLinkService.getOnlineMeetingUrl(appointment.id)) ?? undefined;

    const attendeeEmailData: AttendeeEmailData = {
      firstName: appointment.attendeeInfo?.firstName,
      lastName: appointment.attendeeInfo?.lastName,
      email: appointment.attendeeInfo?.email || '',
      phone: appointment.attendeeInfo?.phone,
    };

    const appointmentEmailData: AppointmentEmailData = {
      appointmentId: appointment.id,
      calendarName: appointment.calendar?.name || 'Calendar',
      start: appointment.start,
      end: appointment.end,
      allDay: resolveAppointmentAllDay(appointment),
      timezone: appointment.calendar?.timezone || 'UTC',
      status: 'confirmed',
      onlineMeetingUrl,
    };

    const icsAttachment = generateIcsAttachment({
      uid: appointment.id,
      start: appointment.start,
      end: appointment.end,
      allDay: resolveAppointmentAllDay(appointment),
      summary: appointment.calendar?.name || 'Calendar',
      timezone: appointment.calendar?.timezone || 'UTC',
      status: 'confirmed',
      attendee: appointment.attendeeInfo?.email
        ? {
            name:
              [appointment.attendeeInfo.firstName, appointment.attendeeInfo.lastName]
                .filter(Boolean)
                .join(' ') || appointment.attendeeInfo.email,
            email: appointment.attendeeInfo.email,
          }
        : undefined,
      sequence: 1,
      url: onlineMeetingUrl,
      location: onlineMeetingUrl ? 'Online Meeting' : undefined,
    });

    if (attendeeEmailData.email) {
      try {
        await this.mailService.sendAppointmentConfirmedEmail(
          attendeeEmailData,
          appointmentEmailData,
          cancellationUrl,
          icsAttachment,
          this.getTemplateContext(appointment),
        );
        this.logger.debug(
          `Appointment confirmed email sent to attendee: ${attendeeEmailData.email}`,
        );
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Failed to send appointment confirmed email to attendee: ${message}`);
      }
    }

    if (appointment.calendar?.id) {
      try {
        const owners = await this.calendarMembersService.getCalendarOwners(appointment.calendar.id);
        const dashboardUrl = this.getDashboardCalendarUrl(appointment.calendar);

        for (const owner of owners) {
          try {
            await this.mailService.sendAppointmentOwnerNotification(
              owner,
              attendeeEmailData,
              appointmentEmailData,
              'confirmed',
              dashboardUrl,
              undefined,
              undefined,
              icsAttachment,
              this.getTemplateContext(appointment),
            );
            this.logger.debug(`Appointment confirmed notification sent to owner: ${owner.email}`);
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(
              `Failed to send appointment confirmed notification to owner ${owner.email}: ${message}`,
            );
          }
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Failed to get calendar owners for notification: ${message}`);
      }
    }
  }

  private async sendAppointmentCancelledEmails(
    appointment: Appointment,
    cancelledBy: 'attendee' | 'admin',
    reason?: string,
  ): Promise<void> {
    const attendeeEmailData: AttendeeEmailData = {
      firstName: appointment.attendeeInfo?.firstName,
      lastName: appointment.attendeeInfo?.lastName,
      email: appointment.attendeeInfo?.email || '',
      phone: appointment.attendeeInfo?.phone,
    };

    const appointmentEmailData: AppointmentEmailData = {
      appointmentId: appointment.id,
      calendarName: appointment.calendar?.name || 'Calendar',
      start: appointment.start,
      end: appointment.end,
      allDay: resolveAppointmentAllDay(appointment),
      timezone: appointment.calendar?.timezone || 'UTC',
      status: 'cancelled',
    };

    const icsAttachment = generateIcsAttachment({
      uid: appointment.id,
      start: appointment.start,
      end: appointment.end,
      allDay: resolveAppointmentAllDay(appointment),
      summary: appointment.calendar?.name || 'Calendar',
      timezone: appointment.calendar?.timezone || 'UTC',
      status: 'cancelled',
      attendee: appointment.attendeeInfo?.email
        ? {
            name:
              [appointment.attendeeInfo.firstName, appointment.attendeeInfo.lastName]
                .filter(Boolean)
                .join(' ') || appointment.attendeeInfo.email,
            email: appointment.attendeeInfo.email,
          }
        : undefined,
      sequence: 2,
    });

    if (attendeeEmailData.email) {
      try {
        await this.mailService.sendAppointmentCancelledEmail(
          attendeeEmailData,
          appointmentEmailData,
          reason,
          icsAttachment,
          this.getTemplateContext(appointment),
        );
        this.logger.debug(
          `Appointment cancelled email sent to attendee: ${attendeeEmailData.email}`,
        );
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Failed to send appointment cancelled email to attendee: ${message}`);
      }
    }

    if (appointment.calendar?.id) {
      try {
        const owners = await this.calendarMembersService.getCalendarOwners(appointment.calendar.id);
        const dashboardUrl = this.getDashboardCalendarUrl(appointment.calendar);

        for (const owner of owners) {
          try {
            await this.mailService.sendAppointmentOwnerNotification(
              owner,
              attendeeEmailData,
              appointmentEmailData,
              'cancelled',
              dashboardUrl,
              cancelledBy,
              reason,
              icsAttachment,
              this.getTemplateContext(appointment),
            );
            this.logger.debug(`Appointment cancelled notification sent to owner: ${owner.email}`);
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Unknown error';
            this.logger.error(
              `Failed to send appointment cancelled notification to owner ${owner.email}: ${message}`,
            );
          }
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        this.logger.error(`Failed to get calendar owners for notification: ${message}`);
      }
    }
  }
}
