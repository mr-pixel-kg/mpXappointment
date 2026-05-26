import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { createMockRepository, type MockRepository } from '../../../test/mocks';
import {
  createMockSchedule,
  resetAvailabilityScheduleFactory,
} from '../../../test/factories/availability-schedule.factory';
import {
  createMockOverride,
  resetAvailabilityOverrideFactory,
} from '../../../test/factories/availability-override.factory';
import { resetCalendarFactory } from '../../../test/factories/calendar.factory';
import { PluginInvokerService } from '../../plugins/infrastructure/services/plugin-invoker.service';
import { AvailabilityOverride } from '../entities/availability-override.entity';
import { AvailabilitySchedule } from '../entities/availability-schedule.entity';
import { DayOfWeek } from '../enums/day-of-week.enum';
import type { ResolvedSchedulingPolicy } from '../../calendars/utils/resolve-scheduling-policy';
import { AvailabilityComputationService, type BusySlot } from './availability-computation.service';

const DEFAULT_POLICY: ResolvedSchedulingPolicy = {
  bufferBeforeMin: 0,
  bufferAfterMin: 0,
  minBookingNoticeMin: 0,
  maxAdvanceBookingDays: null,
  allowCancellation: true,
  cancellationCutoffMin: null,
};

describe('AvailabilityComputationService', () => {
  let service: AvailabilityComputationService;
  let scheduleRepo: MockRepository<AvailabilitySchedule>;
  let overrideRepo: MockRepository<AvailabilityOverride>;
  let mockPluginInvoker: jest.Mocked<Pick<PluginInvokerService, 'getExternalBusySlots'>>;

  const CALENDAR_ID = 'calendar-1';
  const ORG_ID = 'org-1';
  const TIMEZONE = 'UTC';

  beforeEach(async () => {
    resetCalendarFactory();
    resetAvailabilityScheduleFactory();
    resetAvailabilityOverrideFactory();

    scheduleRepo = createMockRepository<AvailabilitySchedule>();
    overrideRepo = createMockRepository<AvailabilityOverride>();
    mockPluginInvoker = {
      getExternalBusySlots: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvailabilityComputationService,
        {
          provide: getRepositoryToken(AvailabilitySchedule),
          useValue: scheduleRepo,
        },
        {
          provide: getRepositoryToken(AvailabilityOverride),
          useValue: overrideRepo,
        },
        {
          provide: PluginInvokerService,
          useValue: mockPluginInvoker,
        },
      ],
    }).compile();

    service = module.get<AvailabilityComputationService>(AvailabilityComputationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  /**
   * Helper: create a date that is guaranteed to be in the future.
   * We use a fixed future year so tests are stable.
   */
  const futureDate = (iso: string): Date => new Date(iso);

  describe('computeAvailableSlots', () => {
    it('should return slots for a single day with schedule', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:00:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(2);
      expect(slots[0].start.toISOString()).toContain('09:00');
      expect(slots[1].start.toISOString()).toContain('09:30');
    });

    it('should return empty for empty schedules', async () => {
      scheduleRepo.find!.mockResolvedValue([]);

      const rangeStart = futureDate('2030-01-07T00:00:00.000Z');
      const rangeEnd = futureDate('2030-01-07T23:59:59.999Z');

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        rangeStart,
        rangeEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots).toEqual([]);
    });

    it('should respect slot duration (30 min slots)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:30:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(3);
      for (const slot of slots) {
        const durationMs = slot.end.getTime() - slot.start.getTime();
        expect(durationMs).toBe(30 * 60 * 1000);
      }
    });

    it('should exclude busy time windows', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:00:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const busySlots: BusySlot[] = [
        {
          start: new Date('2030-01-07T09:00:00.000Z'),
          end: new Date('2030-01-07T09:30:00.000Z'),
        },
      ];

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        busySlots,
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(1);
      expect(slots[0].start.toISOString()).toContain('09:30');
    });

    it('should exclude past time slots', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2030-01-07T09:35:00.000Z'));

      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:00:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(0);
    });

    it('should handle unavailable override (blocks time)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '11:00:00',
      });

      const override = createMockOverride({
        startAt: '2030-01-07T09:00:00',
        endAt: '2030-01-07T10:00:00',
        isAvailable: false,
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([override]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(2);
      expect(slots[0].start.getUTCHours()).toBe(10);
      expect(slots[0].start.getUTCMinutes()).toBe(0);
    });

    it('should drop whole slots overlapping a misaligned blocking override (no partial slots)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '12:00:00',
      });

      const override = createMockOverride({
        startAt: '2030-01-07T10:15:00',
        endAt: '2030-01-07T11:45:00',
        isAvailable: false,
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([override]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      const startTimes = slots.map((s) => `${s.start.getUTCHours()}:${s.start.getUTCMinutes()}`);
      expect(startTimes).toEqual(['9:0', '9:30']);
    });

    it('should handle unavailable override when entity returns Date objects (pg runtime shape)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '11:00:00',
      });

      const override = createMockOverride({
        startAt: new Date(2030, 0, 7, 9, 0, 0) as unknown as string,
        endAt: new Date(2030, 0, 7, 10, 0, 0) as unknown as string,
        isAvailable: false,
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([override]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(2);
      expect(slots[0].start.getUTCHours()).toBe(10);
      expect(slots[0].start.getUTCMinutes()).toBe(0);
    });

    it('should handle available override (adds time outside schedule)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:00:00',
      });

      const override = createMockOverride({
        startAt: '2030-01-07T18:00:00',
        endAt: '2030-01-07T19:00:00',
        isAvailable: true,
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([override]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(4);

      const startHours = slots.map((s) => s.start.getUTCHours());
      expect(startHours).toContain(9);
      expect(startHours).toContain(18);
    });

    it('should work across multiple days', async () => {
      const rangeStart = new Date('2030-01-07T00:00:00.000Z');
      const rangeEnd = new Date('2030-01-08T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const mondaySchedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:00:00',
      });
      const tuesdaySchedule = createMockSchedule({
        dayOfWeek: DayOfWeek.TUESDAY,
        startTime: '14:00:00',
        endTime: '15:00:00',
      });

      scheduleRepo
        .find!.mockResolvedValueOnce([mondaySchedule, tuesdaySchedule])
        .mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        rangeStart,
        rangeEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(4);

      const dates = [...new Set(slots.map((s) => s.date))];
      expect(dates.length).toBe(2);
    });

    it('drops slots earlier than minBookingNoticeMin and keeps later ones', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2030-01-07T08:00:00.000Z'));

      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '11:00:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        { ...DEFAULT_POLICY, minBookingNoticeMin: 120 },
      );

      const starts = slots.map((s) => s.start.toISOString());
      expect(starts).not.toContain('2030-01-07T09:00:00.000Z');
      expect(starts).not.toContain('2030-01-07T09:30:00.000Z');
      expect(starts).toContain('2030-01-07T10:00:00.000Z');
      expect(starts).toContain('2030-01-07T10:30:00.000Z');
    });

    it('drops slots beyond maxAdvanceBookingDays and keeps slots within the horizon', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2030-01-07T00:00:00.000Z'));

      const rangeStart = new Date('2030-01-07T00:00:00.000Z');
      const rangeEnd = new Date('2030-01-14T23:59:59.999Z');

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '09:30:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        rangeStart,
        rangeEnd,
        30,
        [],
        { ...DEFAULT_POLICY, maxAdvanceBookingDays: 3 },
      );

      const dates = slots.map((s) => s.date);
      expect(dates).toContain('2030-01-07');
      expect(dates).not.toContain('2030-01-14');
    });

    it('excludes slots adjacent to a busy window once buffers expand it', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '11:00:00',
      });

      scheduleRepo.find!.mockResolvedValue([schedule]);
      overrideRepo.find!.mockResolvedValue([]);

      const rawBusy: BusySlot[] = [
        {
          start: new Date('2030-01-07T10:00:00.000Z'),
          end: new Date('2030-01-07T10:30:00.000Z'),
        },
      ];

      const noBufferPolicy = { ...DEFAULT_POLICY };
      const bufferedPolicy = { ...DEFAULT_POLICY, bufferBeforeMin: 30, bufferAfterMin: 15 };

      const withoutBuffers = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        service.expandBusyByBuffers(rawBusy, noBufferPolicy),
        noBufferPolicy,
      );

      const withBuffers = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        service.expandBusyByBuffers(rawBusy, bufferedPolicy),
        bufferedPolicy,
      );

      const startsWithout = withoutBuffers.map((s) => s.start.toISOString());
      const startsWith = withBuffers.map((s) => s.start.toISOString());

      expect(startsWithout).toContain('2030-01-07T09:30:00.000Z');
      expect(startsWithout).toContain('2030-01-07T10:30:00.000Z');

      expect(startsWith).not.toContain('2030-01-07T09:30:00.000Z');
      expect(startsWith).not.toContain('2030-01-07T10:30:00.000Z');
      expect(startsWith).toContain('2030-01-07T09:00:00.000Z');
    });
  });

  describe('computeHorizonEnd', () => {
    it('returns null when maxAdvanceBookingDays is null (no horizon)', () => {
      const now = new Date('2030-01-07T12:00:00.000Z');
      expect(service.computeHorizonEnd(now, null, TIMEZONE)).toBeNull();
    });

    it('returns the end of the day N days ahead in the given timezone', () => {
      const now = new Date('2030-01-07T12:00:00.000Z');
      const horizon = service.computeHorizonEnd(now, 3, TIMEZONE);
      expect(horizon).not.toBeNull();

      const lastBookableMoment = new Date('2030-01-10T23:59:59.000Z');
      const firstMomentAfterHorizon = new Date('2030-01-11T00:01:00.000Z');
      expect(horizon!.getTime()).toBeGreaterThanOrEqual(lastBookableMoment.getTime());
      expect(horizon!.getTime()).toBeLessThan(firstMomentAfterHorizon.getTime());
    });
  });

  describe('getSchedules', () => {
    it('should return ordered schedules', async () => {
      const schedules = [
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '12:00:00',
        }),
        createMockSchedule({
          dayOfWeek: DayOfWeek.WEDNESDAY,
          startTime: '10:00:00',
          endTime: '16:00:00',
        }),
      ];

      scheduleRepo.find!.mockResolvedValue(schedules);

      const result = await service.getSchedules(CALENDAR_ID);

      expect(scheduleRepo.find).toHaveBeenCalledWith({
        where: { calendar: { id: CALENDAR_ID } },
        order: { dayOfWeek: 'ASC', startTime: 'ASC' },
      });
      expect(result).toEqual(schedules);
      expect(result.length).toBe(2);
    });

    it('should return empty array when no schedules exist', async () => {
      scheduleRepo.find!.mockResolvedValue([]);

      const result = await service.getSchedules(CALENDAR_ID);

      expect(result).toEqual([]);
    });
  });

  describe('getExternalBusySlots', () => {
    it('should delegate to dataProviderRegistry correctly', async () => {
      const start = new Date('2030-01-07T00:00:00.000Z');
      const end = new Date('2030-01-07T23:59:59.999Z');
      const busySlots = [
        {
          start: new Date('2030-01-07T10:00:00.000Z'),
          end: new Date('2030-01-07T11:00:00.000Z'),
          source: 'external',
        },
      ];

      mockPluginInvoker.getExternalBusySlots.mockResolvedValue(busySlots);

      const result = await service.getExternalBusySlots(ORG_ID, CALENDAR_ID, start, end);

      expect(mockPluginInvoker.getExternalBusySlots).toHaveBeenCalledWith(
        ORG_ID,
        CALENDAR_ID,
        start,
        end,
      );
      expect(result).toEqual(busySlots);
    });

    it('should return the result from dataProviderRegistry', async () => {
      const start = new Date('2030-01-07T00:00:00.000Z');
      const end = new Date('2030-01-07T23:59:59.999Z');

      mockPluginInvoker.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.getExternalBusySlots(ORG_ID, CALENDAR_ID, start, end);

      expect(result).toEqual([]);
    });
  });

  describe('blocking override slot filtering', () => {
    it('should handle no overlap (block entirely before window)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '10:00:00',
        endTime: '11:00:00',
      });

      const override = createMockOverride({
        startAt: '2030-01-07T08:00:00',
        endAt: '2030-01-07T09:00:00',
        isAvailable: false,
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([override]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(2);
    });

    it('should handle full overlap (block covers entire window)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:00:00',
      });

      const override = createMockOverride({
        startAt: '2030-01-07T08:00:00',
        endAt: '2030-01-07T11:00:00',
        isAvailable: false,
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([override]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(0);
    });

    it('should handle partial overlap (block covers start of window)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '11:00:00',
      });

      const override = createMockOverride({
        startAt: '2030-01-07T08:00:00',
        endAt: '2030-01-07T10:00:00',
        isAvailable: false,
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([override]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(2);
      expect(slots[0].start.getUTCHours()).toBe(10);
      expect(slots[0].start.getUTCMinutes()).toBe(0);
    });

    it('should handle split (busy in middle of window)', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '12:00:00',
      });

      const override = createMockOverride({
        startAt: '2030-01-07T10:00:00',
        endAt: '2030-01-07T11:00:00',
        isAvailable: false,
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([override]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(4);
      const hours = slots.map((s) => s.start.getUTCHours());
      expect(hours).toContain(9);
      expect(hours).toContain(11);
      expect(hours).not.toContain(10);
    });
  });

  describe('mergeWindows (tested indirectly)', () => {
    it('should merge adjacent windows', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule1 = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:00:00',
      });
      const schedule2 = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '10:00:00',
        endTime: '11:00:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule1, schedule2]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(4);
      for (let i = 1; i < slots.length; i++) {
        expect(slots[i].start.getTime()).toBe(slots[i - 1].end.getTime());
      }
    });

    it('should merge overlapping windows', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule1 = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:30:00',
      });
      const schedule2 = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '10:00:00',
        endTime: '11:00:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule1, schedule2]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(4);
    });
  });

  describe('generateSlots (tested indirectly)', () => {
    it('should generate exact fit slots', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '10:00:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(2);
      for (const slot of slots) {
        const dur = slot.end.getTime() - slot.start.getTime();
        expect(dur).toBe(30 * 60 * 1000);
      }
    });

    it('should handle remainder when window does not fit full slot', async () => {
      const monday = new Date('2030-01-07T00:00:00.000Z');
      const mondayEnd = new Date('2030-01-07T23:59:59.999Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '09:45:00',
      });

      scheduleRepo.find!.mockResolvedValueOnce([schedule]).mockResolvedValueOnce([]);
      overrideRepo.find!.mockResolvedValue([]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        mondayEnd,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBe(1);
      expect(slots[0].start.getUTCHours()).toBe(9);
      expect(slots[0].start.getUTCMinutes()).toBe(0);
      expect(slots[0].end.getUTCMinutes()).toBe(30);
    });
  });
});
