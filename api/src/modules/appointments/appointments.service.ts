import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { paginate } from 'nestjs-typeorm-paginate';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { CalendarAvailabilityService } from '../calendar-availability/calendar-availability.service';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { FormSubmission } from '../forms/entities/form-submission.entity';
import { SubmissionStatus } from '../forms/enums/submission-status.enum';
import { PluginEventType } from '../plugins/constants/plugin.constants';
import type { AppointmentEventData } from '../plugins/infrastructure/interfaces/event-handler.interface';
import { EventDispatcherService } from '../plugins/infrastructure/services/event-dispatcher.service';
import { Appointment, AttendeeInfo } from './entities/appointment.entity';
import { AppointmentCancellationToken } from './entities/appointment-cancellation-token.entity';
import { AppointmentConfirmationToken } from './entities/appointment-confirmation-token.entity';
import { AppointmentStatus } from './enums/appointment-status.enum';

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

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    @InjectRepository(AppointmentConfirmationToken)
    private readonly confirmationTokenRepository: Repository<AppointmentConfirmationToken>,
    @InjectRepository(AppointmentCancellationToken)
    private readonly cancellationTokenRepository: Repository<AppointmentCancellationToken>,
    @InjectRepository(FormSubmission)
    private readonly submissionRepository: Repository<FormSubmission>,
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
    private readonly eventDispatcher: EventDispatcherService,
    private readonly availabilityService: CalendarAvailabilityService,
  ) {}

  private generateSecureToken(): string {
    return randomBytes(32).toString('hex');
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
      .andWhere('appointment.deletedAt IS NULL')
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

    const availabilityResult = await this.availabilityService.isSlotAvailable({
      calendarId: calendar.id,
      organizationId: calendar.organization.id,
      timezone: calendar.timezone,
      start,
      end,
    });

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
        default:
          throw new BadRequestException('Selected time is not available');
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

    let savedAppointment: Appointment;
    let confirmationToken: string | undefined;
    let cancellationToken: string;

    try {
      const appointment = queryRunner.manager.create(Appointment, {
        calendar: { id: calendar.id },
        formSubmission: { id: submission.id },
        start,
        end,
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

    this.eventDispatcher.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CREATED, {
      organizationId: calendar.organization.id,
      calendarId: calendar.id,
      data: { appointment: savedAppointment, calendar },
      actor: { type: 'system' },
    });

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

  async findById(appointmentId: string): Promise<Appointment> {
    const appointment = await this.appointmentRepository.findOne({
      where: { id: appointmentId },
      relations: ['calendar', 'calendar.organization', 'formSubmission'],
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

    if (startDate) {
      queryBuilder.andWhere('appointment.start >= :startDate', {
        startDate: new Date(startDate),
      });
    }

    if (endDate) {
      queryBuilder.andWhere('appointment.end <= :endDate', {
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

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.APPOINTMENT.CONFIRMED,
      resourceType: 'appointment',
      resourceId: appointmentId,
      status: AuditStatus.SUCCESS,
    });

    this.eventDispatcher.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CONFIRMED, {
      organizationId: appointment.calendar.organization.id,
      calendarId: appointment.calendar.id,
      data: { appointment: updated, calendar: appointment.calendar },
      actor: { type: 'user', userId },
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

    this.eventDispatcher.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CANCELLED, {
      organizationId: appointment.calendar.organization.id,
      calendarId: appointment.calendar.id,
      data: { appointment: updated, calendar: appointment.calendar, reason },
      actor: { type: 'user', userId },
    });

    return updated;
  }

  async confirmByToken(token: string): Promise<Appointment> {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      const tokenRecord = await manager.findOne(AppointmentConfirmationToken, {
        where: { token },
        relations: ['appointment'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!tokenRecord) {
        throw new NotFoundException('Invalid confirmation token');
      }

      if (tokenRecord.isUsed) {
        throw new BadRequestException('Token has already been used');
      }

      if (new Date() > tokenRecord.expiresAt) {
        throw new BadRequestException('Confirmation token has expired');
      }

      const appointment = await manager.findOne(Appointment, {
        where: { id: tokenRecord.appointment.id },
        relations: ['calendar', 'calendar.organization', 'formSubmission'],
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

      tokenRecord.isUsed = true;
      tokenRecord.usedAt = new Date();
      await manager.save(AppointmentConfirmationToken, tokenRecord);

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.APPOINTMENT.CONFIRMED,
        resourceType: 'appointment',
        resourceId: appointment.id,
        status: AuditStatus.SUCCESS,
        metadata: { via: 'token' },
      });

      this.eventDispatcher.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CONFIRMED, {
        organizationId: appointment.calendar.organization.id,
        calendarId: appointment.calendar.id,
        data: { appointment: updated, calendar: appointment.calendar },
        actor: { type: 'token' },
      });

      return updated;
    });
  }

  async cancelByToken(token: string, reason?: string): Promise<void> {
    await this.dataSource.transaction(async (manager: EntityManager) => {
      const tokenRecord = await manager.findOne(AppointmentCancellationToken, {
        where: { token },
        relations: ['appointment'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!tokenRecord) {
        throw new NotFoundException('Invalid cancellation token');
      }

      if (tokenRecord.isUsed) {
        throw new BadRequestException('Token has already been used');
      }

      if (tokenRecord.expiresAt && new Date() > tokenRecord.expiresAt) {
        throw new BadRequestException('Cancellation token has expired');
      }

      const appointment = await manager.findOne(Appointment, {
        where: { id: tokenRecord.appointment.id },
        relations: ['calendar', 'calendar.organization'],
      });

      if (!appointment) {
        throw new NotFoundException('Appointment not found');
      }

      if (appointment.status === AppointmentStatus.CANCELLED) {
        throw new BadRequestException('Appointment is already cancelled');
      }

      appointment.status = AppointmentStatus.CANCELLED;
      appointment.cancelledAt = new Date();
      appointment.cancellationReason = reason || null;
      const updated = await manager.save(Appointment, appointment);

      tokenRecord.isUsed = true;
      tokenRecord.usedAt = new Date();
      tokenRecord.reason = reason || null;
      await manager.save(AppointmentCancellationToken, tokenRecord);

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.APPOINTMENT.CANCELLED,
        resourceType: 'appointment',
        resourceId: appointment.id,
        status: AuditStatus.SUCCESS,
        metadata: { via: 'token', reason },
      });

      this.eventDispatcher.emit<AppointmentEventData>(PluginEventType.APPOINTMENT_CANCELLED, {
        organizationId: appointment.calendar.organization.id,
        calendarId: appointment.calendar.id,
        data: { appointment: updated, calendar: appointment.calendar, reason },
        actor: { type: 'token' },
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
}
