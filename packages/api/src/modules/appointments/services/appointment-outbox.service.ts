import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { JobsOptions } from 'bullmq';
import { Queue } from 'bullmq';
import { EntityManager, LessThan, Repository } from 'typeorm';

import { REGISTERED_QUEUES } from '../../../queue/registered-queues';
import type { PluginEventType } from '../../plugins/constants/plugin.constants';
import {
  AppointmentOutbox,
  type AppointmentOutboxPayload,
  AppointmentOutboxStatus,
} from '../entities/appointment-outbox.entity';

export const APPOINTMENT_SYNC_JOB = 'sync';
export const APPOINTMENT_SWEEP_JOB = 'sweep';
export const APPOINTMENT_SWEEP_SCHEDULER_ID = 'appointment-outbox-sweep';
export const APPOINTMENT_SWEEP_INTERVAL_MS = 60_000;
export const APPOINTMENT_SYNC_STALE_MS = 60_000;
const SWEEP_BATCH_SIZE = 100;

export const APPOINTMENT_SYNC_JOB_OPTIONS: JobsOptions = {
  attempts: 8,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: { age: 24 * 60 * 60, count: 1000 },
  removeOnFail: { age: 7 * 24 * 60 * 60 },
};

export interface AppointmentSyncJobData {
  outboxId: string;
}

export function appointmentSyncJobId(outboxId: string): string {
  return `outbox-${outboxId}`;
}

@Injectable()
export class AppointmentOutboxService {
  private readonly logger = new Logger(AppointmentOutboxService.name);

  constructor(
    @InjectRepository(AppointmentOutbox)
    private readonly outboxRepository: Repository<AppointmentOutbox>,
    @InjectQueue(REGISTERED_QUEUES.APPOINTMENT_SYNC.name)
    private readonly queue: Queue<AppointmentSyncJobData>,
  ) {}

  async record(
    manager: EntityManager,
    appointmentId: string,
    eventType: PluginEventType,
    payload: AppointmentOutboxPayload,
  ): Promise<AppointmentOutbox> {
    const result = await manager
      .createQueryBuilder()
      .insert()
      .into(AppointmentOutbox)
      .values({ appointmentId, eventType, payload, createdAt: () => 'clock_timestamp()' })
      .returning('*')
      .execute();
    return manager.create(AppointmentOutbox, (result.raw as object[])[0]);
  }

  async dispatch(entries: AppointmentOutbox | AppointmentOutbox[]): Promise<void> {
    for (const entry of Array.isArray(entries) ? entries : [entries]) {
      try {
        await this.enqueue(entry.id);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(
          `Could not enqueue appointment sync ${entry.id}, sweep will retry: ${message}`,
        );
      }
    }
  }

  async sweep(): Promise<number> {
    const stale = await this.outboxRepository.find({
      where: {
        status: AppointmentOutboxStatus.PENDING,
        createdAt: LessThan(new Date(Date.now() - APPOINTMENT_SYNC_STALE_MS)),
      },
      order: { createdAt: 'ASC' },
      take: SWEEP_BATCH_SIZE,
    });

    let requeued = 0;
    for (const entry of stale) {
      const job = await this.queue.getJob(appointmentSyncJobId(entry.id));
      const state = job ? await job.getState() : null;

      if (job && state === 'failed') {
        await job.retry('failed');
        requeued++;
        continue;
      }

      if (job && state !== 'completed' && state !== 'unknown') {
        continue;
      }

      if (job) {
        await job.remove();
      }
      await this.enqueue(entry.id);
      requeued++;
    }

    if (requeued > 0) {
      this.logger.warn(`Re-enqueued ${requeued} stale appointment sync job(s)`);
    }
    return requeued;
  }

  async scheduleSweep(): Promise<void> {
    await this.queue.upsertJobScheduler(
      APPOINTMENT_SWEEP_SCHEDULER_ID,
      { every: APPOINTMENT_SWEEP_INTERVAL_MS },
      { name: APPOINTMENT_SWEEP_JOB, opts: { removeOnComplete: true, removeOnFail: 100 } },
    );
  }

  private async enqueue(outboxId: string): Promise<void> {
    await this.queue.add(
      APPOINTMENT_SYNC_JOB,
      { outboxId },
      { ...APPOINTMENT_SYNC_JOB_OPTIONS, jobId: appointmentSyncJobId(outboxId) },
    );
  }
}
