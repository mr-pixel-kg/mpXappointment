import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  type HttpException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { paginate } from 'nestjs-typeorm-paginate';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { BookingInstance } from '../booking-registry/entities/booking-instance.entity';
import {
  type AvailabilityCheckResult,
  CalendarAvailabilityService,
} from '../calendar-availability/calendar-availability.service';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import {
  type ResolvedSchedulingPolicy,
  resolveSchedulingPolicy,
} from '../calendars/utils/resolve-scheduling-policy';
import { FormSubmission } from '../forms/entities/form-submission.entity';
import { SubmissionStatus } from '../forms/enums/submission-status.enum';
import { GroupBookingLink } from '../group-booking-links/entities/group-booking-link.entity';
import { PluginEventType } from '../plugins/constants/plugin.constants';
import { Appointment, AttendeeInfo } from './entities/appointment.entity';
import { AppointmentCancellationToken } from './entities/appointment-cancellation-token.entity';
import { AppointmentConfirmationToken } from './entities/appointment-confirmation-token.entity';
import { AppointmentGroup } from './entities/appointment-group.entity';
import type {
  AppointmentOutbox,
  AppointmentOutboxPayload,
} from './entities/appointment-outbox.entity';
import { AppointmentGroupRole } from './enums/appointment-group-role.enum';
import { AppointmentStatus } from './enums/appointment-status.enum';
import { AppointmentTimeKind } from './enums/appointment-time-kind.enum';
import { APPOINTMENT_EVENT_RELATIONS } from './services/appointment-event-data.builder';
import { AppointmentOutboxService } from './services/appointment-outbox.service';
import { BookingLockService } from './services/booking-lock.service';
import { allDayIntervalFromInstants } from './utils/all-day-interval';
import { toUnavailableException } from './utils/availability-exception';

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

export interface GroupBookingMember {
  calendar: Calendar;
  policy: ResolvedSchedulingPolicy;
}

export interface CreateGroupAppointmentsInput {
  groupBookingLinkId: string;
  host: GroupBookingMember;
  participants: GroupBookingMember[];
  confirmationRequired: boolean;
  submission: FormSubmission;
  start: Date;
  end: Date;
  hostSyncConnected: boolean;
  bookingInstanceId?: string;
}

export interface CreateGroupAppointmentsResult extends CreateAppointmentResult {
  appointment: Appointment;
  groupId: string;
}

interface AppointmentChange {
  appointment: Appointment;
  outbox: AppointmentOutbox;
}

interface IssuedTokens {
  confirmationToken?: string;
  cancellationToken: string;
}

function participantUnavailableException(result: AvailabilityCheckResult): HttpException {
  if (result.reason === 'external_check_failed') {
    return toUnavailableException(result.reason);
  }
  return new ConflictException('Selected time is no longer available');
}

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);
  private readonly CONFIRMATION_TOKEN_EXPIRY_HOURS = 24;
  private readonly CANCELLATION_TOKEN_EXPIRY_DAYS = 30;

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
    private readonly availabilityService: CalendarAvailabilityService,
    private readonly bookingLock: BookingLockService,
    private readonly outboxService: AppointmentOutboxService,
  ) {}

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

  private async markSubmissionFailed(submission: FormSubmission): Promise<void> {
    submission.status = SubmissionStatus.FAILED;
    try {
      await this.submissionRepository.save(submission);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Could not mark submission ${submission.id} as failed: ${message}`);
    }
  }

  private async issueTokens(
    manager: EntityManager,
    appointmentId: string,
    status: AppointmentStatus,
    end: Date,
  ): Promise<IssuedTokens> {
    let confirmationToken: string | undefined;
    if (status === AppointmentStatus.PENDING) {
      const savedConfToken = await manager.save(
        AppointmentConfirmationToken,
        manager.create(AppointmentConfirmationToken, {
          appointment: { id: appointmentId },
          token: this.generateSecureToken(),
          expiresAt: new Date(Date.now() + this.CONFIRMATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000),
        }),
      );
      confirmationToken = savedConfToken.token;
    }

    const savedCancelToken = await manager.save(
      AppointmentCancellationToken,
      manager.create(AppointmentCancellationToken, {
        appointment: { id: appointmentId },
        token: this.generateSecureToken(),
        expiresAt: new Date(
          end.getTime() + this.CANCELLATION_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
        ),
      }),
    );

    return { confirmationToken, cancellationToken: savedCancelToken.token };
  }

  private async findBookingInstance(instanceId: string): Promise<BookingInstance | null> {
    const bookingInstance = await this.bookingInstanceRepository.findOne({
      where: { instanceId },
    });
    if (!bookingInstance) {
      this.logger.warn(
        `BookingInstance with instanceId ${instanceId} not found, proceeding without relation`,
      );
    }
    return bookingInstance;
  }

  private async lockAppointment(
    manager: EntityManager,
    appointmentId: string,
  ): Promise<Appointment> {
    const locked = await manager.findOne(Appointment, {
      where: { id: appointmentId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!locked) {
      throw new NotFoundException('Appointment not found');
    }
    return locked;
  }

  private async tokenAppointmentId(
    manager: EntityManager,
    entity: typeof AppointmentConfirmationToken | typeof AppointmentCancellationToken,
    tokenId: string,
  ): Promise<string> {
    const tokenWithRelation = await manager.findOne(entity, {
      where: { id: tokenId },
      relations: ['appointment'],
    });
    if (!tokenWithRelation?.appointment) {
      throw new NotFoundException('Appointment not found');
    }
    return tokenWithRelation.appointment.id;
  }

  private async loadWithRelations(
    manager: EntityManager,
    appointmentId: string,
  ): Promise<Appointment> {
    const appointment = await manager.findOne(Appointment, {
      where: { id: appointmentId },
      relations: APPOINTMENT_EVENT_RELATIONS,
    });
    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }
    return appointment;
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
      await this.markSubmissionFailed(submission);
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
      await this.markSubmissionFailed(submission);
      throw toUnavailableException(availabilityResult.reason);
    }

    let isAllDay = false;
    if (isSpan) {
      try {
        isAllDay = await this.availabilityService.isFullDaySpan(availabilityOptions);
      } catch (error) {
        await this.markSubmissionFailed(submission);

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

    const bookingInstance = bookingInstanceId
      ? await this.findBookingInstance(bookingInstanceId)
      : null;

    let created: AppointmentChange & IssuedTokens;

    try {
      created = await this.dataSource.transaction(async (manager: EntityManager) => {
        await this.bookingLock.lockCalendars(manager, [calendar.id]);

        const internal = await this.availabilityService.checkInternalConflict(
          manager,
          calendar.id,
          start,
          end,
          policy,
        );
        if (!internal.available) {
          throw toUnavailableException(internal.reason);
        }

        const appointment = await manager.save(
          Appointment,
          manager.create(Appointment, {
            calendar: { id: calendar.id },
            formSubmission: { id: submission.id },
            bookingInstance: bookingInstance ?? undefined,
            start,
            end,
            ...this.buildTimeKindFields(isAllDay, start, end, calendar.timezone),
            status,
            attendeeInfo,
            confirmedAt: status === AppointmentStatus.CONFIRMED ? new Date() : null,
          }),
        );

        submission.status = SubmissionStatus.COMPLETED;
        await manager.save(FormSubmission, submission);

        const tokens = await this.issueTokens(manager, appointment.id, status, end);

        const outbox = await this.outboxService.record(
          manager,
          appointment.id,
          PluginEventType.APPOINTMENT_CREATED,
          { actor: { type: 'system' }, appointmentStatus: status, notify: true },
        );

        return { appointment, outbox, ...tokens };
      });
    } catch (error) {
      await this.markSubmissionFailed(submission);
      throw error;
    }

    const savedAppointment = created.appointment;
    savedAppointment.bookingInstance = bookingInstance;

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

    await this.outboxService.dispatch(created.outbox);

    const message =
      status === AppointmentStatus.PENDING
        ? 'Booking submitted. Awaiting confirmation.'
        : 'Booking confirmed.';

    return {
      appointment: savedAppointment,
      message,
      confirmationToken: created.confirmationToken,
      cancellationToken: created.cancellationToken,
    };
  }

  async createGroupFromSubmission(
    input: CreateGroupAppointmentsInput,
  ): Promise<CreateGroupAppointmentsResult> {
    const { host, participants, submission, start, end } = input;
    const organizationId = host.calendar.organization.id;

    const checkOptions = (member: GroupBookingMember) => ({
      calendarId: member.calendar.id,
      organizationId,
      timezone: member.calendar.timezone,
      start,
      end,
      policy: member.policy,
    });

    const [hostResult, ...participantResults] = await Promise.all([
      this.availabilityService.isSlotAvailable(checkOptions(host)),
      ...participants.map((member) =>
        this.availabilityService.isSlotAvailable(checkOptions(member)),
      ),
    ]);

    if (!hostResult.available) {
      await this.markSubmissionFailed(submission);
      throw toUnavailableException(hostResult.reason);
    }

    const participantFailure = participantResults.find((result) => !result.available);
    if (participantFailure) {
      await this.markSubmissionFailed(submission);
      throw participantUnavailableException(participantFailure);
    }

    const status = input.confirmationRequired
      ? AppointmentStatus.PENDING
      : AppointmentStatus.CONFIRMED;
    const confirmedAt = status === AppointmentStatus.CONFIRMED ? new Date() : null;

    const bookingInstance = input.bookingInstanceId
      ? await this.findBookingInstance(input.bookingInstanceId)
      : null;

    const attendeeInfo: AttendeeInfo = {
      firstName: submission.extractedFields?.firstName,
      lastName: submission.extractedFields?.lastName,
      email: submission.extractedFields?.email,
      phone: submission.extractedFields?.phone,
    };

    let created: {
      group: AppointmentGroup;
      appointments: Appointment[];
      outbox: AppointmentOutbox[];
    } & IssuedTokens;

    try {
      created = await this.dataSource.transaction(async (manager: EntityManager) => {
        await this.bookingLock.lockCalendars(manager, [
          host.calendar.id,
          ...participants.map((member) => member.calendar.id),
        ]);

        const hostConflict = await this.availabilityService.checkInternalConflict(
          manager,
          host.calendar.id,
          start,
          end,
          host.policy,
        );
        if (!hostConflict.available) {
          throw toUnavailableException(hostConflict.reason);
        }

        for (const member of participants) {
          const conflict = await this.availabilityService.checkInternalConflict(
            manager,
            member.calendar.id,
            start,
            end,
            member.policy,
          );
          if (!conflict.available) {
            throw participantUnavailableException(conflict);
          }
        }

        const group = await manager.save(
          AppointmentGroup,
          manager.create(AppointmentGroup, {
            organization: { id: organizationId },
            groupBookingLink: { id: input.groupBookingLinkId },
            hostCalendar: { id: host.calendar.id },
            hostSyncConnected: input.hostSyncConnected,
          }),
        );

        const members: [GroupBookingMember, AppointmentGroupRole][] = [
          [host, AppointmentGroupRole.HOST],
          ...participants.map(
            (member) =>
              [member, AppointmentGroupRole.PARTICIPANT] as [
                GroupBookingMember,
                AppointmentGroupRole,
              ],
          ),
        ];

        const appointments: Appointment[] = [];
        for (const [member, groupRole] of members) {
          appointments.push(
            await manager.save(
              Appointment,
              manager.create(Appointment, {
                calendar: { id: member.calendar.id },
                formSubmission: { id: submission.id },
                bookingInstance: bookingInstance ?? undefined,
                group: { id: group.id },
                groupRole,
                start,
                end,
                ...this.buildTimeKindFields(false, start, end, member.calendar.timezone),
                status,
                attendeeInfo,
                confirmedAt,
              }),
            ),
          );
        }

        submission.status = SubmissionStatus.COMPLETED;
        await manager.save(FormSubmission, submission);

        const hostAppointment = appointments[0];
        const tokens = await this.issueTokens(manager, hostAppointment.id, status, end);

        await manager.increment(
          GroupBookingLink,
          { id: input.groupBookingLinkId },
          'bookingCount',
          1,
        );
        await manager.update(GroupBookingLink, input.groupBookingLinkId, {
          lastBookedAt: new Date(),
        });

        const outbox: AppointmentOutbox[] = [];
        for (const appointment of appointments) {
          outbox.push(
            await this.outboxService.record(
              manager,
              appointment.id,
              PluginEventType.APPOINTMENT_CREATED,
              {
                actor: { type: 'system' },
                appointmentStatus: status,
                notify: appointment.id === hostAppointment.id,
              },
            ),
          );
        }

        return { group, appointments, outbox, ...tokens };
      });
    } catch (error) {
      await this.markSubmissionFailed(submission);
      throw error;
    }

    const [hostAppointment] = created.appointments;
    hostAppointment.bookingInstance = bookingInstance;

    this.logger.debug(
      `Group appointment ${created.group.id} created with ${created.appointments.length} appointments (${status}) from submission ${submission.id}`,
    );

    for (const appointment of created.appointments) {
      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.APPOINTMENT.CREATED,
        resourceType: 'appointment',
        resourceId: appointment.id,
        status: AuditStatus.SUCCESS,
        metadata: {
          calendarId: appointment.calendar.id,
          submissionId: submission.id,
          appointmentStatus: status,
          groupId: created.group.id,
          groupRole: appointment.groupRole,
          groupBookingLinkId: input.groupBookingLinkId,
          start: start.toISOString(),
          end: end.toISOString(),
        },
      });
    }

    await this.outboxService.dispatch(created.outbox);

    return {
      appointment: hostAppointment,
      groupId: created.group.id,
      message:
        status === AppointmentStatus.PENDING
          ? 'Booking submitted. Awaiting confirmation.'
          : 'Booking confirmed.',
      confirmationToken: created.confirmationToken,
      cancellationToken: created.cancellationToken,
    };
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
        'group',
        'group.groupBookingLink',
        'group.appointments',
        'group.appointments.calendar',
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
      .leftJoinAndSelect('appointment.group', 'group')
      .leftJoinAndSelect('group.groupBookingLink', 'groupLink')
      .leftJoinAndSelect('group.appointments', 'groupMember')
      .leftJoinAndSelect('groupMember.calendar', 'groupMemberCalendar')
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

  private async lockAffected(
    manager: EntityManager,
    appointmentId: string,
  ): Promise<{ anchor: Appointment; targets: Appointment[] }> {
    const reference = await manager.findOne(Appointment, {
      where: { id: appointmentId },
      relations: { group: true },
    });
    if (!reference) {
      throw new NotFoundException('Appointment not found');
    }

    if (!reference.group) {
      const anchor = await this.lockAppointment(manager, appointmentId);
      return { anchor, targets: [anchor] };
    }

    await manager
      .createQueryBuilder(AppointmentGroup, 'appointmentGroup')
      .where('appointmentGroup.id = :groupId', { groupId: reference.group.id })
      .setLock('pessimistic_write')
      .getOne();

    const targets = await manager
      .createQueryBuilder(Appointment, 'appointment')
      .where('appointment.groupId = :groupId', { groupId: reference.group.id })
      .orderBy('appointment.id', 'ASC')
      .setLock('pessimistic_write')
      .getMany();

    const anchor = targets.find((target) => target.id === appointmentId);
    if (!anchor) {
      throw new NotFoundException('Appointment not found');
    }
    return { anchor, targets };
  }

  private notifyTargetId(anchor: Appointment, targets: Appointment[]): string {
    return (targets.find((target) => target.groupRole === AppointmentGroupRole.HOST) ?? anchor).id;
  }

  private async applyTransition(
    manager: EntityManager,
    targets: Appointment[],
    notifyId: string,
    changes: Partial<
      Pick<Appointment, 'status' | 'confirmedAt' | 'cancelledAt' | 'cancellationReason'>
    >,
    eventType: PluginEventType,
    payload: Omit<AppointmentOutboxPayload, 'notify'>,
  ): Promise<AppointmentOutbox[]> {
    const outbox: AppointmentOutbox[] = [];
    for (const target of targets) {
      await manager.update(Appointment, target.id, changes);
      Object.assign(target, changes);
      outbox.push(
        await this.outboxService.record(manager, target.id, eventType, {
          ...payload,
          notify: target.id === notifyId,
        }),
      );
    }
    return outbox;
  }

  private refreshLoadedMembers(appointment: Appointment, changed: Appointment[]): void {
    for (const member of appointment.group?.appointments ?? []) {
      const updated = changed.find((target) => target.id === member.id);
      if (updated) {
        member.status = updated.status;
        member.confirmedAt = updated.confirmedAt;
        member.cancelledAt = updated.cancelledAt;
        member.cancellationReason = updated.cancellationReason;
      }
    }
  }

  private assertConfirmable(anchor: Appointment): void {
    if (anchor.groupRole === AppointmentGroupRole.PARTICIPANT) {
      throw new BadRequestException(
        'Group bookings can only be confirmed from the host appointment',
      );
    }
  }

  async confirm(appointmentId: string, userId: string): Promise<Appointment> {
    const appointment = await this.findById(appointmentId);

    const { outbox, affected } = await this.dataSource.transaction(
      async (manager: EntityManager) => {
        const { anchor, targets } = await this.lockAffected(manager, appointmentId);

        if (anchor.status === AppointmentStatus.CONFIRMED) {
          throw new BadRequestException('Appointment is already confirmed');
        }

        if (anchor.status === AppointmentStatus.CANCELLED) {
          throw new BadRequestException('Cannot confirm a cancelled appointment');
        }

        this.assertConfirmable(anchor);

        const pending = targets.filter((target) => target.status === AppointmentStatus.PENDING);
        const confirmedAt = new Date();
        appointment.status = AppointmentStatus.CONFIRMED;
        appointment.confirmedAt = confirmedAt;

        return {
          affected: pending,
          outbox: await this.applyTransition(
            manager,
            pending,
            anchor.id,
            { status: AppointmentStatus.CONFIRMED, confirmedAt },
            PluginEventType.APPOINTMENT_CONFIRMED,
            {
              actor: { type: 'user', userId },
              appointmentStatus: AppointmentStatus.CONFIRMED,
            },
          ),
        };
      },
    );

    this.refreshLoadedMembers(appointment, affected);

    for (const target of affected) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.APPOINTMENT.CONFIRMED,
        resourceType: 'appointment',
        resourceId: target.id,
        status: AuditStatus.SUCCESS,
      });
    }

    await this.outboxService.dispatch(outbox);

    return appointment;
  }

  async cancel(appointmentId: string, userId: string, reason?: string): Promise<Appointment> {
    const appointment = await this.findById(appointmentId);

    const { outbox, affected } = await this.dataSource.transaction(
      async (manager: EntityManager) => {
        const { anchor, targets } = await this.lockAffected(manager, appointmentId);

        if (anchor.status === AppointmentStatus.CANCELLED) {
          throw new BadRequestException('Appointment is already cancelled');
        }

        const active = targets.filter((target) => target.status !== AppointmentStatus.CANCELLED);
        const cancelledAt = new Date();
        appointment.status = AppointmentStatus.CANCELLED;
        appointment.cancelledAt = cancelledAt;
        appointment.cancellationReason = reason || null;

        return {
          affected: active,
          outbox: await this.applyTransition(
            manager,
            active,
            this.notifyTargetId(anchor, active),
            {
              status: AppointmentStatus.CANCELLED,
              cancelledAt,
              cancellationReason: reason || null,
            },
            PluginEventType.APPOINTMENT_CANCELLED,
            {
              actor: { type: 'user', userId },
              appointmentStatus: AppointmentStatus.CANCELLED,
              reason,
              cancelledBy: 'admin',
            },
          ),
        };
      },
    );

    this.refreshLoadedMembers(appointment, affected);

    for (const target of affected) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.APPOINTMENT.CANCELLED,
        resourceType: 'appointment',
        resourceId: target.id,
        status: AuditStatus.SUCCESS,
        metadata: { reason },
      });
    }

    await this.outboxService.dispatch(outbox);

    return appointment;
  }

  async confirmByToken(token: string): Promise<Appointment> {
    const { appointment, outbox, affected } = await this.dataSource.transaction(
      async (manager: EntityManager) => {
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

        const appointmentId = await this.tokenAppointmentId(
          manager,
          AppointmentConfirmationToken,
          lockedToken.id,
        );
        const { anchor, targets } = await this.lockAffected(manager, appointmentId);

        if (anchor.status !== AppointmentStatus.PENDING) {
          throw new BadRequestException(`Cannot confirm appointment with status: ${anchor.status}`);
        }

        this.assertConfirmable(anchor);

        const pending = targets.filter((target) => target.status === AppointmentStatus.PENDING);
        const confirmedAt = new Date();
        const outbox = await this.applyTransition(
          manager,
          pending,
          anchor.id,
          { status: AppointmentStatus.CONFIRMED, confirmedAt },
          PluginEventType.APPOINTMENT_CONFIRMED,
          { actor: { type: 'token' }, appointmentStatus: AppointmentStatus.CONFIRMED },
        );

        lockedToken.isUsed = true;
        lockedToken.usedAt = confirmedAt;
        await manager.save(AppointmentConfirmationToken, lockedToken);

        return {
          appointment: await this.loadWithRelations(manager, anchor.id),
          outbox,
          affected: pending,
        };
      },
    );

    for (const target of affected) {
      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.APPOINTMENT.CONFIRMED,
        resourceType: 'appointment',
        resourceId: target.id,
        status: AuditStatus.SUCCESS,
        metadata: { via: 'token' },
      });
    }

    await this.outboxService.dispatch(outbox);

    return appointment;
  }

  async cancelByToken(token: string, reason?: string): Promise<void> {
    const { outbox, affected } = await this.dataSource.transaction(
      async (manager: EntityManager) => {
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

        const appointmentId = await this.tokenAppointmentId(
          manager,
          AppointmentCancellationToken,
          lockedToken.id,
        );
        const { anchor, targets } = await this.lockAffected(manager, appointmentId);
        const appointment = await this.loadWithRelations(manager, anchor.id);

        if (anchor.status === AppointmentStatus.CANCELLED) {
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
          anchor.start.getTime() - Date.now() < policy.cancellationCutoffMin * 60_000
        ) {
          throw new BadRequestException('Cancellation window has closed');
        }

        const active = targets.filter((target) => target.status !== AppointmentStatus.CANCELLED);
        const cancelledAt = new Date();
        const outbox = await this.applyTransition(
          manager,
          active,
          this.notifyTargetId(anchor, active),
          {
            status: AppointmentStatus.CANCELLED,
            cancelledAt,
            cancellationReason: reason || null,
          },
          PluginEventType.APPOINTMENT_CANCELLED,
          {
            actor: { type: 'token' },
            appointmentStatus: AppointmentStatus.CANCELLED,
            reason,
            cancelledBy: 'attendee',
          },
        );

        lockedToken.isUsed = true;
        lockedToken.usedAt = cancelledAt;
        lockedToken.reason = reason || null;
        await manager.save(AppointmentCancellationToken, lockedToken);

        return { outbox, affected: active };
      },
    );

    for (const target of affected) {
      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.APPOINTMENT.CANCELLED,
        resourceType: 'appointment',
        resourceId: target.id,
        status: AuditStatus.SUCCESS,
        metadata: { via: 'token', reason },
      });
    }

    await this.outboxService.dispatch(outbox);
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
}
