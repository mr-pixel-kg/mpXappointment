import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DelayedError, type Job } from 'bullmq';
import { LessThan, Repository } from 'typeorm';

import { REGISTERED_QUEUES } from '../../../queue/registered-queues';
import type { PluginIdEnum } from '../../plugins/constants/plugin.constants';
import type { AppointmentEventData } from '../../plugins/infrastructure/interfaces/event-handler.interface';
import { PluginInvokerService } from '../../plugins/infrastructure/services/plugin-invoker.service';
import { Appointment } from '../entities/appointment.entity';
import { AppointmentOutbox, AppointmentOutboxStatus } from '../entities/appointment-outbox.entity';
import {
  APPOINTMENT_EVENT_RELATIONS,
  AppointmentEventDataBuilder,
} from '../services/appointment-event-data.builder';
import { AppointmentNotificationsService } from '../services/appointment-notifications.service';
import {
  APPOINTMENT_SWEEP_JOB,
  AppointmentOutboxService,
  type AppointmentSyncJobData,
} from '../services/appointment-outbox.service';

export const APPOINTMENT_SYNC_ORDER_DELAY_MS = 2000;
export const APPOINTMENT_NOTIFY_AFTER_ATTEMPTS = 3;

@Processor(REGISTERED_QUEUES.APPOINTMENT_SYNC.name, { concurrency: 5 })
export class AppointmentSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(AppointmentSyncProcessor.name);

  constructor(
    @InjectRepository(AppointmentOutbox)
    private readonly outboxRepository: Repository<AppointmentOutbox>,
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    private readonly outboxService: AppointmentOutboxService,
    private readonly eventDataBuilder: AppointmentEventDataBuilder,
    private readonly notifications: AppointmentNotificationsService,
    private readonly pluginInvoker: PluginInvokerService,
  ) {
    super();
  }

  async process(job: Job<AppointmentSyncJobData>, token?: string): Promise<void> {
    if (job.name === APPOINTMENT_SWEEP_JOB) {
      await this.outboxService.sweep();
      return;
    }

    const entry = await this.outboxRepository.findOne({ where: { id: job.data.outboxId } });
    if (!entry || entry.status !== AppointmentOutboxStatus.PENDING) {
      return;
    }

    if (await this.hasEarlierPendingEntry(entry)) {
      await job.moveToDelayed(Date.now() + APPOINTMENT_SYNC_ORDER_DELAY_MS, token);
      throw new DelayedError();
    }

    const attempt = job.attemptsMade + 1;
    const finalAttempt = attempt >= (job.opts.attempts ?? 1);
    entry.attempts = attempt;

    let error: string | null;
    try {
      error = await this.run(entry, attempt, finalAttempt);
    } catch (thrown) {
      error = thrown instanceof Error ? thrown.message : 'Unknown error';
    }

    if (error === null) {
      await this.finish(entry, AppointmentOutboxStatus.COMPLETED, null);
      return;
    }

    if (finalAttempt) {
      this.logger.error(
        `Appointment sync ${entry.id} (${entry.eventType}) gave up after ${attempt} attempts: ${error}`,
      );
      await this.finish(entry, AppointmentOutboxStatus.FAILED, error);
      return;
    }

    entry.lastError = error;
    await this.outboxRepository.save(entry);
    throw new Error(error);
  }

  private async run(
    entry: AppointmentOutbox,
    attempt: number,
    finalAttempt: boolean,
  ): Promise<string | null> {
    const appointment = await this.appointmentRepository.findOne({
      where: { id: entry.appointmentId },
      relations: APPOINTMENT_EVENT_RELATIONS,
    });
    if (!appointment) return null;

    const data = await this.eventDataBuilder.build(appointment, entry.eventType, entry.payload);
    const outcomes = await this.pluginInvoker.dispatchEvent<AppointmentEventData>(
      entry.eventType,
      {
        organizationId: appointment.calendar.organization.id,
        calendarId: appointment.calendar.id,
        data,
        actor: entry.payload.actor,
      },
      entry.completedHandlers as PluginIdEnum[],
    );

    const succeeded = outcomes
      .filter((outcome) => outcome.status === 'succeeded' || outcome.status === 'skipped')
      .map((outcome) => outcome.pluginId);
    const errors = outcomes
      .filter((outcome) => outcome.status === 'failed' || outcome.status === 'unavailable')
      .map((outcome) => `${outcome.pluginId}: ${outcome.error ?? outcome.status}`);

    entry.completedHandlers = [...entry.completedHandlers, ...succeeded];

    if (
      entry.payload.notify &&
      !entry.notifiedAt &&
      (errors.length === 0 || attempt >= APPOINTMENT_NOTIFY_AFTER_ATTEMPTS || finalAttempt)
    ) {
      try {
        await this.notifications.notify(entry.eventType, appointment, entry.payload);
        entry.notifiedAt = new Date();
      } catch (thrown) {
        errors.push(`notify: ${thrown instanceof Error ? thrown.message : 'Unknown error'}`);
      }
    }

    return errors.length > 0 ? errors.join('; ') : null;
  }

  private async hasEarlierPendingEntry(entry: AppointmentOutbox): Promise<boolean> {
    return this.outboxRepository.exists({
      where: {
        appointmentId: entry.appointmentId,
        status: AppointmentOutboxStatus.PENDING,
        createdAt: LessThan(entry.createdAt),
      },
    });
  }

  private async finish(
    entry: AppointmentOutbox,
    status: AppointmentOutboxStatus,
    error: string | null,
  ): Promise<void> {
    entry.status = status;
    entry.lastError = error;
    entry.completedAt = new Date();
    await this.outboxRepository.save(entry);
  }
}
