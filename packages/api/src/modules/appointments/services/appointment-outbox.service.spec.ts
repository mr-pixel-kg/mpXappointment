import type { Queue } from 'bullmq';
import type { EntityManager, Repository } from 'typeorm';

import { createMockRepository, type MockRepository } from '../../../test/mocks';
import { PluginEventType } from '../../plugins/constants/plugin.constants';
import { AppointmentOutbox, AppointmentOutboxStatus } from '../entities/appointment-outbox.entity';
import { AppointmentStatus } from '../enums/appointment-status.enum';
import {
  APPOINTMENT_SWEEP_JOB,
  APPOINTMENT_SWEEP_SCHEDULER_ID,
  APPOINTMENT_SYNC_JOB,
  APPOINTMENT_SYNC_JOB_OPTIONS,
  AppointmentOutboxService,
  type AppointmentSyncJobData,
} from './appointment-outbox.service';

describe('AppointmentOutboxService', () => {
  let outboxRepository: MockRepository<AppointmentOutbox>;
  let queue: {
    add: jest.Mock;
    getJob: jest.Mock;
    upsertJobScheduler: jest.Mock;
  };
  let service: AppointmentOutboxService;

  const entry = (id: string) => ({ id }) as AppointmentOutbox;

  const job = (state: string) => ({
    getState: jest.fn().mockResolvedValue(state),
    retry: jest.fn().mockResolvedValue(undefined),
    remove: jest.fn().mockResolvedValue(undefined),
  });

  beforeEach(() => {
    outboxRepository = createMockRepository<AppointmentOutbox>();
    queue = {
      add: jest.fn().mockResolvedValue(undefined),
      getJob: jest.fn().mockResolvedValue(undefined),
      upsertJobScheduler: jest.fn().mockResolvedValue(undefined),
    };
    service = new AppointmentOutboxService(
      outboxRepository as unknown as Repository<AppointmentOutbox>,
      queue as unknown as Queue<AppointmentSyncJobData>,
    );
  });

  describe('record', () => {
    it('inserts the row through the transaction manager, stamped with the insert time', async () => {
      const builder = {
        insert: jest.fn().mockReturnThis(),
        into: jest.fn().mockReturnThis(),
        values: jest.fn().mockReturnThis(),
        returning: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ raw: [{ id: 'o-1', appointmentId: 'appt-1' }] }),
      };
      const manager = {
        createQueryBuilder: jest.fn(() => builder),
        create: jest.fn((_entity: unknown, value: object) => ({ ...value })),
      };
      const payload = {
        actor: { type: 'system' as const },
        appointmentStatus: AppointmentStatus.PENDING,
        notify: true,
      };

      const result = await service.record(
        manager as unknown as EntityManager,
        'appt-1',
        PluginEventType.APPOINTMENT_CREATED,
        payload,
      );

      expect(builder.into).toHaveBeenCalledWith(AppointmentOutbox);
      const values = builder.values.mock.calls[0][0] as Record<string, unknown>;
      expect(values).toMatchObject({
        appointmentId: 'appt-1',
        eventType: PluginEventType.APPOINTMENT_CREATED,
        payload,
      });
      expect((values.createdAt as () => string)()).toBe('clock_timestamp()');
      expect(result.id).toBe('o-1');
    });
  });

  describe('dispatch', () => {
    it('enqueues one job per entry with a deterministic id', async () => {
      await service.dispatch([entry('a'), entry('b')]);

      expect(queue.add).toHaveBeenCalledWith(
        APPOINTMENT_SYNC_JOB,
        { outboxId: 'a' },
        { ...APPOINTMENT_SYNC_JOB_OPTIONS, jobId: 'outbox-a' },
      );
      expect(queue.add).toHaveBeenCalledWith(
        APPOINTMENT_SYNC_JOB,
        { outboxId: 'b' },
        expect.objectContaining({ jobId: 'outbox-b' }),
      );
    });

    it('accepts a single entry', async () => {
      await service.dispatch(entry('a'));

      expect(queue.add).toHaveBeenCalledTimes(1);
    });

    it('swallows enqueue failures so the sweep can pick the entry up later', async () => {
      queue.add.mockRejectedValueOnce(new Error('redis down'));

      await expect(service.dispatch([entry('a'), entry('b')])).resolves.toBeUndefined();
      expect(queue.add).toHaveBeenCalledTimes(2);
    });
  });

  describe('sweep', () => {
    it('only looks at stale pending entries', async () => {
      outboxRepository.find!.mockResolvedValue([]);

      await service.sweep();

      expect(outboxRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: AppointmentOutboxStatus.PENDING }),
          order: { createdAt: 'ASC' },
        }),
      );
    });

    it('enqueues entries whose job is missing', async () => {
      outboxRepository.find!.mockResolvedValue([entry('a')]);

      const requeued = await service.sweep();

      expect(requeued).toBe(1);
      expect(queue.add).toHaveBeenCalledWith(
        APPOINTMENT_SYNC_JOB,
        { outboxId: 'a' },
        expect.objectContaining({ jobId: 'outbox-a' }),
      );
    });

    it('retries entries whose job has failed', async () => {
      const failed = job('failed');
      outboxRepository.find!.mockResolvedValue([entry('a')]);
      queue.getJob.mockResolvedValue(failed);

      await service.sweep();

      expect(failed.retry).toHaveBeenCalledWith('failed');
      expect(queue.add).not.toHaveBeenCalled();
    });

    it.each(['active', 'waiting', 'delayed', 'prioritized', 'waiting-children'])(
      'leaves %s jobs alone',
      async (state) => {
        const inFlight = job(state);
        outboxRepository.find!.mockResolvedValue([entry('a')]);
        queue.getJob.mockResolvedValue(inFlight);

        const requeued = await service.sweep();

        expect(requeued).toBe(0);
        expect(inFlight.remove).not.toHaveBeenCalled();
        expect(queue.add).not.toHaveBeenCalled();
      },
    );

    it('replaces a completed job whose entry is still pending', async () => {
      const completed = job('completed');
      outboxRepository.find!.mockResolvedValue([entry('a')]);
      queue.getJob.mockResolvedValue(completed);

      await service.sweep();

      expect(completed.remove).toHaveBeenCalled();
      expect(queue.add).toHaveBeenCalledTimes(1);
    });
  });

  describe('scheduleSweep', () => {
    it('upserts a repeatable sweep job', async () => {
      await service.scheduleSweep();

      expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
        APPOINTMENT_SWEEP_SCHEDULER_ID,
        { every: 60_000 },
        expect.objectContaining({ name: APPOINTMENT_SWEEP_JOB }),
      );
    });
  });
});
