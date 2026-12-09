import { DelayedError, type Job } from 'bullmq';
import type { Repository } from 'typeorm';

import { createMockRepository, type MockRepository } from '../../../test/mocks';
import {
  createMockAppointment,
  createMockCalendar,
  createMockOrganization,
} from '../../../test/factories';
import { PluginEventType, PluginIdEnum } from '../../plugins/constants/plugin.constants';
import type {
  EventHandlerOutcome,
  PluginInvokerService,
} from '../../plugins/infrastructure/services/plugin-invoker.service';
import type { Appointment } from '../entities/appointment.entity';
import {
  type AppointmentOutbox,
  AppointmentOutboxStatus,
} from '../entities/appointment-outbox.entity';
import { AppointmentStatus } from '../enums/appointment-status.enum';
import type { AppointmentEventDataBuilder } from '../services/appointment-event-data.builder';
import type { AppointmentNotificationsService } from '../services/appointment-notifications.service';
import {
  APPOINTMENT_SWEEP_JOB,
  APPOINTMENT_SYNC_JOB,
  type AppointmentOutboxService,
  type AppointmentSyncJobData,
} from '../services/appointment-outbox.service';
import { AppointmentSyncProcessor } from './appointment-sync.processor';

describe('AppointmentSyncProcessor', () => {
  let outboxRepository: MockRepository<AppointmentOutbox>;
  let appointmentRepository: MockRepository<Appointment>;
  let outboxService: jest.Mocked<Pick<AppointmentOutboxService, 'sweep'>>;
  let eventDataBuilder: jest.Mocked<Pick<AppointmentEventDataBuilder, 'build'>>;
  let notifications: jest.Mocked<Pick<AppointmentNotificationsService, 'notify'>>;
  let pluginInvoker: jest.Mocked<Pick<PluginInvokerService, 'dispatchEvent'>>;
  let processor: AppointmentSyncProcessor;
  let appointment: Appointment;

  const buildEntry = (overrides: Partial<AppointmentOutbox> = {}): AppointmentOutbox => ({
    id: 'outbox-1',
    appointmentId: appointment.id,
    eventType: PluginEventType.APPOINTMENT_CREATED,
    payload: {
      actor: { type: 'system' },
      appointmentStatus: AppointmentStatus.CONFIRMED,
      notify: true,
    },
    status: AppointmentOutboxStatus.PENDING,
    completedHandlers: [],
    attempts: 0,
    lastError: null,
    notifiedAt: null,
    createdAt: new Date('2030-01-01T10:00:00Z'),
    completedAt: null,
    ...overrides,
  });

  const buildJob = (overrides: { attemptsMade?: number; attempts?: number; name?: string } = {}) =>
    ({
      name: overrides.name ?? APPOINTMENT_SYNC_JOB,
      data: { outboxId: 'outbox-1' },
      attemptsMade: overrides.attemptsMade ?? 0,
      opts: { attempts: overrides.attempts ?? 8 },
      moveToDelayed: jest.fn().mockResolvedValue(undefined),
    }) as unknown as Job<AppointmentSyncJobData> & { moveToDelayed: jest.Mock };

  const outcome = (
    pluginId: PluginIdEnum,
    status: EventHandlerOutcome['status'],
    error?: string,
  ): EventHandlerOutcome => ({ pluginId, status, error });

  const lastSavedEntry = () =>
    outboxRepository.save!.mock.calls[outboxRepository.save!.mock.calls.length - 1][0];

  beforeEach(() => {
    const organization = createMockOrganization();
    appointment = createMockAppointment({
      calendar: createMockCalendar({ organization }),
    });

    outboxRepository = createMockRepository<AppointmentOutbox>();
    outboxRepository.exists!.mockResolvedValue(false);
    outboxRepository.save!.mockImplementation((entry: AppointmentOutbox) => Promise.resolve(entry));
    appointmentRepository = createMockRepository<Appointment>();
    appointmentRepository.findOne!.mockResolvedValue(appointment);

    outboxService = { sweep: jest.fn().mockResolvedValue(0) };
    eventDataBuilder = { build: jest.fn().mockResolvedValue({ appointment }) };
    notifications = { notify: jest.fn().mockResolvedValue(undefined) };
    pluginInvoker = { dispatchEvent: jest.fn().mockResolvedValue([]) };

    processor = new AppointmentSyncProcessor(
      outboxRepository as unknown as Repository<AppointmentOutbox>,
      appointmentRepository as unknown as Repository<Appointment>,
      outboxService as unknown as AppointmentOutboxService,
      eventDataBuilder as unknown as AppointmentEventDataBuilder,
      notifications as unknown as AppointmentNotificationsService,
      pluginInvoker as unknown as PluginInvokerService,
    );
  });

  it('runs the sweep for sweep jobs', async () => {
    await processor.process(buildJob({ name: APPOINTMENT_SWEEP_JOB }));

    expect(outboxService.sweep).toHaveBeenCalled();
    expect(outboxRepository.findOne).not.toHaveBeenCalled();
  });

  it('ignores entries that are no longer pending', async () => {
    outboxRepository.findOne!.mockResolvedValue(
      buildEntry({ status: AppointmentOutboxStatus.COMPLETED }),
    );

    await processor.process(buildJob());

    expect(pluginInvoker.dispatchEvent).not.toHaveBeenCalled();
    expect(notifications.notify).not.toHaveBeenCalled();
  });

  it('delays itself while an earlier entry for the same appointment is pending', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry());
    outboxRepository.exists!.mockResolvedValue(true);
    const job = buildJob();

    await expect(processor.process(job, 'lock-token')).rejects.toBeInstanceOf(DelayedError);

    expect(job.moveToDelayed).toHaveBeenCalledWith(expect.any(Number), 'lock-token');
    expect(pluginInvoker.dispatchEvent).not.toHaveBeenCalled();
  });

  it('completes the entry without dispatching when the appointment is gone', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry());
    appointmentRepository.findOne!.mockResolvedValue(null);

    await processor.process(buildJob());

    expect(pluginInvoker.dispatchEvent).not.toHaveBeenCalled();
    expect(lastSavedEntry().status).toBe(AppointmentOutboxStatus.COMPLETED);
  });

  it('dispatches the event, notifies once and completes when every handler succeeds', async () => {
    const entry = buildEntry();
    outboxRepository.findOne!.mockResolvedValue(entry);
    pluginInvoker.dispatchEvent.mockResolvedValue([
      outcome(PluginIdEnum.MICROSOFT_CALENDAR, 'succeeded'),
      outcome(PluginIdEnum.DISCORD, 'skipped'),
    ]);

    await processor.process(buildJob());

    expect(pluginInvoker.dispatchEvent).toHaveBeenCalledWith(
      PluginEventType.APPOINTMENT_CREATED,
      {
        organizationId: appointment.calendar.organization.id,
        calendarId: appointment.calendar.id,
        data: { appointment },
        actor: { type: 'system' },
      },
      [],
    );
    expect(notifications.notify).toHaveBeenCalledWith(
      PluginEventType.APPOINTMENT_CREATED,
      appointment,
      entry.payload,
    );

    const saved = lastSavedEntry();
    expect(saved.status).toBe(AppointmentOutboxStatus.COMPLETED);
    expect(saved.completedHandlers).toEqual([
      PluginIdEnum.MICROSOFT_CALENDAR,
      PluginIdEnum.DISCORD,
    ]);
    expect(saved.notifiedAt).toBeInstanceOf(Date);
    expect(saved.completedAt).toBeInstanceOf(Date);
  });

  it('records progress, holds the notification and throws so BullMQ retries a failed handler', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry());
    pluginInvoker.dispatchEvent.mockResolvedValue([
      outcome(PluginIdEnum.GOOGLE_CALENDAR, 'succeeded'),
      outcome(PluginIdEnum.MICROSOFT_CALENDAR, 'failed', 'graph 503'),
    ]);

    await expect(processor.process(buildJob({ attemptsMade: 0 }))).rejects.toThrow(
      `${PluginIdEnum.MICROSOFT_CALENDAR}: graph 503`,
    );

    expect(notifications.notify).not.toHaveBeenCalled();
    const saved = lastSavedEntry();
    expect(saved.status).toBe(AppointmentOutboxStatus.PENDING);
    expect(saved.completedHandlers).toEqual([PluginIdEnum.GOOGLE_CALENDAR]);
    expect(saved.attempts).toBe(1);
    expect(saved.lastError).toContain('graph 503');
  });

  it('skips handlers that already succeeded on a previous attempt', async () => {
    outboxRepository.findOne!.mockResolvedValue(
      buildEntry({ completedHandlers: [PluginIdEnum.GOOGLE_CALENDAR] }),
    );
    pluginInvoker.dispatchEvent.mockResolvedValue([
      outcome(PluginIdEnum.MICROSOFT_CALENDAR, 'succeeded'),
    ]);

    await processor.process(buildJob({ attemptsMade: 1 }));

    expect(pluginInvoker.dispatchEvent).toHaveBeenCalledWith(expect.anything(), expect.anything(), [
      PluginIdEnum.GOOGLE_CALENDAR,
    ]);
    expect(lastSavedEntry().completedHandlers).toEqual([
      PluginIdEnum.GOOGLE_CALENDAR,
      PluginIdEnum.MICROSOFT_CALENDAR,
    ]);
  });

  it('treats an unavailable plugin as a failure to retry', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry());
    pluginInvoker.dispatchEvent.mockResolvedValue([
      outcome(PluginIdEnum.MICROSOFT_CALENDAR, 'unavailable'),
    ]);

    await expect(processor.process(buildJob())).rejects.toThrow('unavailable');
  });

  it('sends the notification anyway once the sync has failed three times', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry());
    pluginInvoker.dispatchEvent.mockResolvedValue([
      outcome(PluginIdEnum.MICROSOFT_CALENDAR, 'failed', 'timeout'),
    ]);

    await expect(processor.process(buildJob({ attemptsMade: 2 }))).rejects.toThrow('timeout');

    expect(notifications.notify).toHaveBeenCalledTimes(1);
    expect(lastSavedEntry().notifiedAt).toBeInstanceOf(Date);
  });

  it('does not notify twice', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry({ notifiedAt: new Date() }));
    pluginInvoker.dispatchEvent.mockResolvedValue([
      outcome(PluginIdEnum.MICROSOFT_CALENDAR, 'succeeded'),
    ]);

    await processor.process(buildJob({ attemptsMade: 4 }));

    expect(notifications.notify).not.toHaveBeenCalled();
  });

  it('never notifies entries recorded without notify', async () => {
    const entry = buildEntry();
    entry.payload = { ...entry.payload, notify: false };
    outboxRepository.findOne!.mockResolvedValue(entry);

    await processor.process(buildJob());

    expect(notifications.notify).not.toHaveBeenCalled();
    expect(lastSavedEntry().status).toBe(AppointmentOutboxStatus.COMPLETED);
  });

  it('keeps synced handlers and retries when the notification fails', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry());
    pluginInvoker.dispatchEvent.mockResolvedValue([
      outcome(PluginIdEnum.MICROSOFT_CALENDAR, 'succeeded'),
    ]);
    notifications.notify.mockRejectedValue(new Error('smtp down'));

    await expect(processor.process(buildJob())).rejects.toThrow('notify: smtp down');

    const saved = lastSavedEntry();
    expect(saved.status).toBe(AppointmentOutboxStatus.PENDING);
    expect(saved.completedHandlers).toEqual([PluginIdEnum.MICROSOFT_CALENDAR]);
    expect(saved.notifiedAt).toBeFalsy();
  });

  it('marks the entry failed when loading the appointment throws on the final attempt', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry());
    appointmentRepository.findOne!.mockRejectedValue(new Error('connection lost'));

    await processor.process(buildJob({ attemptsMade: 7, attempts: 8 }));

    const saved = lastSavedEntry();
    expect(saved.status).toBe(AppointmentOutboxStatus.FAILED);
    expect(saved.lastError).toBe('connection lost');
  });

  it('marks the entry failed without throwing on the final attempt', async () => {
    outboxRepository.findOne!.mockResolvedValue(buildEntry());
    pluginInvoker.dispatchEvent.mockResolvedValue([
      outcome(PluginIdEnum.MICROSOFT_CALENDAR, 'failed', 'invalid_grant'),
    ]);

    await processor.process(buildJob({ attemptsMade: 7, attempts: 8 }));

    const saved = lastSavedEntry();
    expect(saved.status).toBe(AppointmentOutboxStatus.FAILED);
    expect(saved.lastError).toContain('invalid_grant');
    expect(saved.completedAt).toBeInstanceOf(Date);
    expect(notifications.notify).toHaveBeenCalledTimes(1);
  });
});
