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
  let mockPluginInvoker: jest.Mocked<
    Pick<PluginInvokerService, 'getExternalBusySlots' | 'getExternalAvailableWindows'>
  >;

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
      getExternalAvailableWindows: jest.fn().mockResolvedValue([]),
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
      overrideRepo.find!.mockResolvedValue([]);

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

    it('should generate slots from an available override with no weekly schedule', async () => {
      scheduleRepo.find!.mockResolvedValue([]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-07T09:00:00',
          endAt: '2030-01-07T11:00:00',
          isAvailable: true,
        }),
      ]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        futureDate('2030-01-07T00:00:00.000Z'),
        futureDate('2030-01-07T23:59:59.999Z'),
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots).toHaveLength(4);
      expect(slots[0].start.toISOString()).toBe('2030-01-07T09:00:00.000Z');
      expect(slots[3].end.toISOString()).toBe('2030-01-07T11:00:00.000Z');
    });

    it('should not spill override slots into adjacent days', async () => {
      scheduleRepo.find!.mockResolvedValue([]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-07T00:00:00',
          endAt: '2030-01-09T23:59:00',
          isAvailable: true,
        }),
      ]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        futureDate('2030-01-07T00:00:00.000Z'),
        futureDate('2030-01-07T23:59:59.999Z'),
        60,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.every((s) => s.date === '2030-01-07')).toBe(true);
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

  describe('conflictWindowForCandidate', () => {
    it('rejects exactly the candidates that overlap buffered existing appointments', () => {
      const policy = { ...DEFAULT_POLICY, bufferBeforeMin: 30, bufferAfterMin: 15 };
      const existing: BusySlot = {
        start: new Date('2030-01-07T10:00:00.000Z'),
        end: new Date('2030-01-07T10:30:00.000Z'),
      };
      const [buffered] = service.expandBusyByBuffers([existing], policy);
      const overlaps = (a: BusySlot, b: BusySlot) => a.start < b.end && a.end > b.start;

      for (let minute = 8 * 60; minute <= 12 * 60; minute += 5) {
        const start = new Date(Date.UTC(2030, 0, 7, 0, minute));
        const candidate = { start, end: new Date(start.getTime() + 30 * 60_000) };
        const window = service.conflictWindowForCandidate(candidate.start, candidate.end, policy);

        expect(overlaps(window, existing)).toBe(overlaps(candidate, buffered));
      }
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

      mockPluginInvoker.getExternalBusySlots.mockResolvedValue({
        items: busySlots,
        failures: [],
      });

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

      mockPluginInvoker.getExternalBusySlots.mockResolvedValue({ items: [], failures: [] });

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

  describe('computeDayAvailability', () => {
    const monday = new Date('2030-01-07T00:00:00.000Z');
    const sunday = new Date('2030-01-13T23:59:59.999Z');

    const weekdaySchedules = [
      DayOfWeek.MONDAY,
      DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY,
      DayOfWeek.THURSDAY,
      DayOfWeek.FRIDAY,
    ].map((dayOfWeek) =>
      createMockSchedule({ dayOfWeek, startTime: '09:00:00', endTime: '17:00:00' }),
    );

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));
    });

    it('should mark days without schedule coverage', async () => {
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      overrideRepo.find!.mockResolvedValue([]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        sunday,
        [],
        DEFAULT_POLICY,
      );

      expect(days).toHaveLength(7);
      expect(days.map((d) => d.date)).toEqual([
        '2030-01-07',
        '2030-01-08',
        '2030-01-09',
        '2030-01-10',
        '2030-01-11',
        '2030-01-12',
        '2030-01-13',
      ]);
      expect(days.slice(0, 5).every((d) => d.hasSchedule && d.available && d.startAllowed)).toBe(
        true,
      );
      expect(days[5]).toEqual({
        date: '2030-01-12',
        hasSchedule: false,
        available: false,
        startAllowed: false,
        windowStart: null,
        windowEnd: null,
      });
      expect(days[6].hasSchedule).toBe(false);
    });

    it('should expose first and last window bounds', async () => {
      const splitShift = [
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '12:00:00',
        }),
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '13:00:00',
          endTime: '17:00:00',
        }),
      ];
      scheduleRepo.find!.mockResolvedValue(splitShift);
      overrideRepo.find!.mockResolvedValue([]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        new Date('2030-01-07T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      expect(days).toHaveLength(1);
      expect(days[0].windowStart!.toISOString()).toBe('2030-01-07T09:00:00.000Z');
      expect(days[0].windowEnd!.toISOString()).toBe('2030-01-07T17:00:00.000Z');
    });

    it('should mark a day unavailable when any window overlaps a busy slot', async () => {
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      overrideRepo.find!.mockResolvedValue([]);

      const busySlots: BusySlot[] = [
        {
          start: new Date('2030-01-09T10:00:00.000Z'),
          end: new Date('2030-01-09T10:30:00.000Z'),
        },
      ];

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        sunday,
        busySlots,
        DEFAULT_POLICY,
      );

      const wednesday = days.find((d) => d.date === '2030-01-09')!;
      expect(wednesday.hasSchedule).toBe(true);
      expect(wednesday.available).toBe(false);
      expect(days.find((d) => d.date === '2030-01-08')!.available).toBe(true);
    });

    it('should mark a day unavailable when a blocking override overlaps', async () => {
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-10T00:00:00',
          endAt: '2030-01-10T23:59:59',
          isAvailable: false,
        }),
      ]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        sunday,
        [],
        DEFAULT_POLICY,
      );

      expect(days.find((d) => d.date === '2030-01-10')!.available).toBe(false);
      expect(days.find((d) => d.date === '2030-01-11')!.available).toBe(true);
    });

    it('should treat an available override as schedule coverage', async () => {
      scheduleRepo.find!.mockResolvedValue([]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-12T10:00:00',
          endAt: '2030-01-12T16:00:00',
          isAvailable: true,
        }),
      ]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        new Date('2030-01-12T00:00:00.000Z'),
        new Date('2030-01-12T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      expect(days[0].hasSchedule).toBe(true);
      expect(days[0].available).toBe(true);
      expect(days[0].windowStart!.toISOString()).toBe('2030-01-12T10:00:00.000Z');
    });

    it('should clip a multi-day available override to each day', async () => {
      scheduleRepo.find!.mockResolvedValue([]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-07T00:00:00',
          endAt: '2030-01-10T23:59:00',
          isAvailable: true,
        }),
      ]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        new Date('2030-01-07T00:00:00.000Z'),
        new Date('2030-01-10T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      for (const day of days) {
        expect(day.hasSchedule).toBe(true);
        expect(day.available).toBe(true);
        expect(day.windowStart!.toISOString().slice(0, 10)).toBe(day.date);
        expect(day.windowEnd!.getTime() - day.windowStart!.getTime()).toBeLessThan(
          25 * 60 * 60 * 1000,
        );
      }
    });

    it('should not let a booking on one day block other days of a multi-day override', async () => {
      scheduleRepo.find!.mockResolvedValue([]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-07T00:00:00',
          endAt: '2030-01-10T23:59:00',
          isAvailable: true,
        }),
      ]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        new Date('2030-01-07T00:00:00.000Z'),
        new Date('2030-01-10T23:59:59.999Z'),
        [
          {
            start: new Date('2030-01-08T10:00:00.000Z'),
            end: new Date('2030-01-08T11:00:00.000Z'),
          },
        ],
        DEFAULT_POLICY,
      );

      expect(days.find((d) => d.date === '2030-01-07')!.available).toBe(true);
      expect(days.find((d) => d.date === '2030-01-08')!.available).toBe(false);
      expect(days.find((d) => d.date === '2030-01-09')!.available).toBe(true);
      expect(days.find((d) => d.date === '2030-01-10')!.available).toBe(true);
    });

    it('should disallow starts before the booking notice', async () => {
      jest.setSystemTime(new Date('2030-01-07T05:00:00.000Z'));
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      overrideRepo.find!.mockResolvedValue([]);

      const days = await service.computeDayAvailability(CALENDAR_ID, TIMEZONE, monday, sunday, [], {
        ...DEFAULT_POLICY,
        minBookingNoticeMin: 600,
      });

      const first = days.find((d) => d.date === '2030-01-07')!;
      expect(first.available).toBe(true);
      expect(first.startAllowed).toBe(false);
      expect(days.find((d) => d.date === '2030-01-08')!.startAllowed).toBe(true);
    });

    it('should disallow starts beyond the booking horizon', async () => {
      jest.setSystemTime(new Date('2030-01-01T00:00:00.000Z'));
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      overrideRepo.find!.mockResolvedValue([]);

      const days = await service.computeDayAvailability(CALENDAR_ID, TIMEZONE, monday, sunday, [], {
        ...DEFAULT_POLICY,
        maxAdvanceBookingDays: 8,
      });

      expect(days.find((d) => d.date === '2030-01-08')!.startAllowed).toBe(true);
      expect(days.find((d) => d.date === '2030-01-10')!.startAllowed).toBe(false);
    });

    it('should disallow starts on days whose window already began', async () => {
      jest.setSystemTime(new Date('2030-01-07T10:00:00.000Z'));
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      overrideRepo.find!.mockResolvedValue([]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        monday,
        sunday,
        [],
        DEFAULT_POLICY,
      );

      expect(days.find((d) => d.date === '2030-01-07')!.startAllowed).toBe(false);
      expect(days.find((d) => d.date === '2030-01-08')!.startAllowed).toBe(true);
    });

    it('should compute windows in the calendar timezone', async () => {
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ]);
      overrideRepo.find!.mockResolvedValue([]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        'Europe/Berlin',
        monday,
        new Date('2030-01-07T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      expect(days[0].windowStart!.toISOString()).toBe('2030-01-07T08:00:00.000Z');
      expect(days[0].windowEnd!.toISOString()).toBe('2030-01-07T16:00:00.000Z');
    });
  });

  describe('daylight saving transitions', () => {
    const BERLIN = 'Europe/Berlin';
    const NEW_YORK = 'America/New_York';

    const allDaySchedules = Object.values(DayOfWeek).map((dayOfWeek) =>
      createMockSchedule({ dayOfWeek, startTime: '09:00:00', endTime: '17:00:00' }),
    );

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2030-01-01T00:00:00.000Z'));
      overrideRepo.find!.mockResolvedValue([]);
    });

    it('keeps local 09:00-17:00 across the Berlin spring-forward day', async () => {
      scheduleRepo.find!.mockResolvedValue(allDaySchedules);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        BERLIN,
        new Date('2030-03-30T00:00:00.000Z'),
        new Date('2030-03-31T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      const beforeDst = days.find((d) => d.date === '2030-03-30')!;
      const onDst = days.find((d) => d.date === '2030-03-31')!;

      expect(beforeDst.windowStart!.toISOString()).toBe('2030-03-30T08:00:00.000Z');
      expect(onDst.windowStart!.toISOString()).toBe('2030-03-31T07:00:00.000Z');
      expect(onDst.windowEnd!.toISOString()).toBe('2030-03-31T15:00:00.000Z');
    });

    it('keeps local 09:00-17:00 across the Berlin fall-back day', async () => {
      scheduleRepo.find!.mockResolvedValue(allDaySchedules);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        BERLIN,
        new Date('2030-10-26T00:00:00.000Z'),
        new Date('2030-10-27T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      const beforeDst = days.find((d) => d.date === '2030-10-26')!;
      const onDst = days.find((d) => d.date === '2030-10-27')!;

      expect(beforeDst.windowStart!.toISOString()).toBe('2030-10-26T07:00:00.000Z');
      expect(onDst.windowStart!.toISOString()).toBe('2030-10-27T08:00:00.000Z');
      expect(onDst.windowEnd!.toISOString()).toBe('2030-10-27T16:00:00.000Z');
    });

    it('labels every day exactly once across a DST boundary in a western timezone', async () => {
      scheduleRepo.find!.mockResolvedValue(allDaySchedules);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        NEW_YORK,
        new Date('2030-03-09T00:00:00.000Z'),
        new Date('2030-03-12T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      const dates = days.map((d) => d.date);
      expect(new Set(dates).size).toBe(dates.length);
      expect(dates).toContain('2030-03-10');
      expect(days.every((d) => d.hasSchedule)).toBe(true);
    });

    it('clips a multi-day available override to local midnight across a DST change', async () => {
      scheduleRepo.find!.mockResolvedValue([]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-03-30T00:00:00',
          endAt: '2030-03-31T23:59:00',
          isAvailable: true,
        }),
      ]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        BERLIN,
        new Date('2030-03-30T00:00:00.000Z'),
        new Date('2030-03-31T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      const springForward = days.find((d) => d.date === '2030-03-31')!;

      expect(springForward.hasSchedule).toBe(true);
      expect(springForward.windowStart!.toISOString()).toBe('2030-03-30T23:00:00.000Z');
      expect(
        springForward.windowEnd!.getTime() - springForward.windowStart!.getTime(),
      ).toBeLessThanOrEqual(24 * 60 * 60 * 1000);
    });

    it('ignores a midnight-boundary override that covers no time on the day', async () => {
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.TUESDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-06-11T00:00:00',
          endAt: '2030-06-11T00:00:00',
          isAvailable: false,
        }),
      ]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        'UTC',
        new Date('2030-06-11T00:00:00.000Z'),
        new Date('2030-06-11T23:59:59.999Z'),
        60,
        [],
        DEFAULT_POLICY,
      );

      expect(slots).toHaveLength(8);
      expect(slots[0].start.toISOString()).toBe('2030-06-11T09:00:00.000Z');
    });

    it('ignores a midnight-boundary override when computing day availability', async () => {
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.TUESDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-06-11T00:00:00',
          endAt: '2030-06-11T00:00:00',
          isAvailable: false,
        }),
      ]);

      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        'UTC',
        new Date('2030-06-11T00:00:00.000Z'),
        new Date('2030-06-11T23:59:59.999Z'),
        [],
        DEFAULT_POLICY,
      );

      expect(days[0].hasSchedule).toBe(true);
      expect(days[0].available).toBe(true);
      expect(days[0].windowStart!.toISOString()).toBe('2030-06-11T09:00:00.000Z');
    });

    it('applies the schedule of the requested weekday in a negative-offset timezone', async () => {
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ]);

      const monday = await service.computeAvailableSlots(
        CALENDAR_ID,
        NEW_YORK,
        new Date('2030-06-10T00:00:00.000Z'),
        new Date('2030-06-10T23:59:59.999Z'),
        60,
        [],
        DEFAULT_POLICY,
      );

      expect(monday.length).toBeGreaterThan(0);
      for (const slot of monday) {
        expect(slot.date).toBe('2030-06-10');
      }

      const sunday = await service.computeAvailableSlots(
        CALENDAR_ID,
        NEW_YORK,
        new Date('2030-06-09T00:00:00.000Z'),
        new Date('2030-06-09T23:59:59.999Z'),
        60,
        [],
        DEFAULT_POLICY,
      );

      expect(sunday).toHaveLength(0);
    });

    it('applies an override on the final day when the range ends at that day midnight', async () => {
      const day = new Date('2030-01-07T00:00:00.000Z');

      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));

      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '11:00:00',
        }),
      ]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startDate: '2030-01-07',
          endDate: '2030-01-08',
          isAvailable: false,
        }),
      ]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        day,
        day,
        30,
        [],
        DEFAULT_POLICY,
      );

      expect(slots).toHaveLength(0);
    });

    it('does not leak slots into the neighbouring day in a negative-offset timezone', async () => {
      scheduleRepo.find!.mockResolvedValue(allDaySchedules);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        NEW_YORK,
        new Date('2030-06-10T00:00:00.000Z'),
        new Date('2030-06-10T23:59:59.999Z'),
        60,
        [],
        DEFAULT_POLICY,
      );

      expect(slots.length).toBeGreaterThan(0);
      for (const slot of slots) {
        const localDay = new Intl.DateTimeFormat('sv-SE', {
          timeZone: NEW_YORK,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(slot.start);
        expect(localDay).toBe('2030-06-10');
      }
    });
  });

  describe('external available windows', () => {
    const SUNDAY = new Date('2030-01-06T00:00:00.000Z');
    const SUNDAY_END = new Date('2030-01-06T23:59:59.999Z');

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));
      scheduleRepo.find!.mockResolvedValue([]);
      overrideRepo.find!.mockResolvedValue([]);
    });

    it('opens bookable time on a day with no schedule at all', async () => {
      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        SUNDAY,
        SUNDAY_END,
        60,
        [],
        DEFAULT_POLICY,
        [
          {
            start: new Date('2030-01-06T09:00:00.000Z'),
            end: new Date('2030-01-06T11:00:00.000Z'),
          },
        ],
      );

      expect(slots.map((s) => s.start.toISOString())).toEqual([
        '2030-01-06T09:00:00.000Z',
        '2030-01-06T10:00:00.000Z',
      ]);
    });

    it('still returns nothing when there are no windows and no schedule', async () => {
      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        SUNDAY,
        SUNDAY_END,
        60,
        [],
        DEFAULT_POLICY,
        [],
      );

      expect(slots).toEqual([]);
    });

    it('lets a blocking override clip an external window', async () => {
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          isAvailable: false,
          startAt: '2030-01-06T10:00:00',
          endAt: '2030-01-06T11:00:00',
        }),
      ]);

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        SUNDAY,
        SUNDAY_END,
        60,
        [],
        DEFAULT_POLICY,
        [
          {
            start: new Date('2030-01-06T09:00:00.000Z'),
            end: new Date('2030-01-06T11:00:00.000Z'),
          },
        ],
      );

      expect(slots.map((s) => s.start.toISOString())).toEqual(['2030-01-06T09:00:00.000Z']);
    });

    it('lets an overlapping busy slot remove time inside an external window', async () => {
      const busy: BusySlot[] = [
        {
          start: new Date('2030-01-06T09:00:00.000Z'),
          end: new Date('2030-01-06T10:00:00.000Z'),
        },
      ];

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        SUNDAY,
        SUNDAY_END,
        60,
        busy,
        DEFAULT_POLICY,
        [
          {
            start: new Date('2030-01-06T09:00:00.000Z'),
            end: new Date('2030-01-06T11:00:00.000Z'),
          },
        ],
      );

      expect(slots.map((s) => s.start.toISOString())).toEqual(['2030-01-06T10:00:00.000Z']);
    });

    it('clips a multi-day window at local midnight boundaries', async () => {
      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        SUNDAY,
        new Date('2030-01-07T23:59:59.999Z'),
        60,
        [],
        DEFAULT_POLICY,
        [
          {
            start: new Date('2030-01-06T22:00:00.000Z'),
            end: new Date('2030-01-07T02:00:00.000Z'),
          },
        ],
      );

      const byDate = slots.reduce<Record<string, string[]>>((acc, slot) => {
        acc[slot.date] = acc[slot.date] ?? [];
        acc[slot.date].push(slot.start.toISOString());
        return acc;
      }, {});

      expect(byDate['2030-01-06']).toEqual(['2030-01-06T22:00:00.000Z']);
      expect(byDate['2030-01-07']).toEqual([
        '2030-01-07T00:00:00.000Z',
        '2030-01-07T01:00:00.000Z',
      ]);
    });

    it('produces the same slots as an equivalent isAvailable override', async () => {
      const window = {
        start: new Date('2030-01-06T09:00:00.000Z'),
        end: new Date('2030-01-06T11:00:00.000Z'),
      };

      const fromExternal = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        SUNDAY,
        SUNDAY_END,
        60,
        [],
        DEFAULT_POLICY,
        [window],
      );

      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          isAvailable: true,
          startAt: '2030-01-06T09:00:00',
          endAt: '2030-01-06T11:00:00',
        }),
      ]);

      const fromOverride = await service.computeAvailableSlots(
        CALENDAR_ID,
        TIMEZONE,
        SUNDAY,
        SUNDAY_END,
        60,
        [],
        DEFAULT_POLICY,
        [],
      );

      expect(fromExternal.map((s) => s.start.toISOString())).toEqual(
        fromOverride.map((s) => s.start.toISOString()),
      );
    });

    it('keeps external windows aligned to wall clock across a DST transition', async () => {
      const BERLIN = 'Europe/Berlin';

      const slots = await service.computeAvailableSlots(
        CALENDAR_ID,
        BERLIN,
        new Date('2030-03-31T00:00:00.000Z'),
        new Date('2030-03-31T23:59:59.999Z'),
        60,
        [],
        DEFAULT_POLICY,
        [
          {
            start: new Date('2030-03-31T08:00:00.000Z'),
            end: new Date('2030-03-31T10:00:00.000Z'),
          },
        ],
      );

      expect(slots.map((s) => s.start.toISOString())).toEqual([
        '2030-03-31T08:00:00.000Z',
        '2030-03-31T09:00:00.000Z',
      ]);
    });

    it('marks a day available in computeDayAvailability from an external window alone', async () => {
      const days = await service.computeDayAvailability(
        CALENDAR_ID,
        TIMEZONE,
        SUNDAY,
        SUNDAY_END,
        [],
        DEFAULT_POLICY,
        [
          {
            start: new Date('2030-01-06T09:00:00.000Z'),
            end: new Date('2030-01-06T11:00:00.000Z'),
          },
        ],
      );

      expect(days).toHaveLength(1);
      expect(days[0].hasSchedule).toBe(true);
      expect(days[0].available).toBe(true);
      expect(days[0].windowStart?.toISOString()).toBe('2030-01-06T09:00:00.000Z');
      expect(days[0].windowEnd?.toISOString()).toBe('2030-01-06T11:00:00.000Z');
    });
  });

  describe('getExternalAvailableWindows', () => {
    it('delegates to the plugin invoker', async () => {
      const windows = [
        {
          start: new Date('2030-01-06T09:00:00.000Z'),
          end: new Date('2030-01-06T11:00:00.000Z'),
        },
      ];
      mockPluginInvoker.getExternalAvailableWindows.mockResolvedValue({
        items: windows.map((w) => ({ ...w, source: 'microsoft-calendar' })),
        failures: [],
      });

      const start = new Date('2030-01-06T00:00:00.000Z');
      const end = new Date('2030-01-06T23:59:59.999Z');

      const result = await service.getExternalAvailableWindows(ORG_ID, CALENDAR_ID, start, end);

      expect(mockPluginInvoker.getExternalAvailableWindows).toHaveBeenCalledWith(
        ORG_ID,
        CALENDAR_ID,
        start,
        end,
      );
      expect(result).toHaveLength(1);
    });
  });

  describe('computeFreeIntervals', () => {
    const iso = (intervals: { start: Date; end: Date }[]) =>
      intervals.map((i) => [i.start.toISOString(), i.end.toISOString()]);

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2029-12-01T00:00:00.000Z'));
      overrideRepo.find!.mockResolvedValue([]);
    });

    it('returns schedule windows in the calendar timezone as UTC intervals', async () => {
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ]);

      const result = await service.computeFreeIntervals(
        CALENDAR_ID,
        'America/New_York',
        new Date('2030-01-07T00:00:00.000Z'),
        new Date('2030-01-07T00:00:00.000Z'),
        [],
        DEFAULT_POLICY,
      );

      expect(iso(result.intervals)).toEqual([
        ['2030-01-07T14:00:00.000Z', '2030-01-07T22:00:00.000Z'],
      ]);
      expect(result.latestStart).toBeNull();
    });

    it('subtracts busy slots and blocking overrides', async () => {
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ]);
      overrideRepo.find!.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-07T13:00:00',
          endAt: '2030-01-07T14:00:00',
          isAvailable: false,
        }),
      ]);
      const busy: BusySlot[] = [
        { start: new Date('2030-01-07T10:00:00.000Z'), end: new Date('2030-01-07T11:00:00.000Z') },
        { start: new Date('2030-01-07T10:30:00.000Z'), end: new Date('2030-01-07T11:15:00.000Z') },
      ];

      const result = await service.computeFreeIntervals(
        CALENDAR_ID,
        TIMEZONE,
        new Date('2030-01-07T00:00:00.000Z'),
        new Date('2030-01-07T00:00:00.000Z'),
        busy,
        DEFAULT_POLICY,
      );

      expect(iso(result.intervals)).toEqual([
        ['2030-01-07T09:00:00.000Z', '2030-01-07T10:00:00.000Z'],
        ['2030-01-07T11:15:00.000Z', '2030-01-07T13:00:00.000Z'],
        ['2030-01-07T14:00:00.000Z', '2030-01-07T17:00:00.000Z'],
      ]);
    });

    it('starts intervals no earlier than the minimum booking notice', async () => {
      jest.setSystemTime(new Date('2030-01-07T08:00:00.000Z'));
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '12:00:00',
        }),
      ]);

      const result = await service.computeFreeIntervals(
        CALENDAR_ID,
        TIMEZONE,
        new Date('2030-01-07T00:00:00.000Z'),
        new Date('2030-01-07T00:00:00.000Z'),
        [],
        { ...DEFAULT_POLICY, minBookingNoticeMin: 120 },
      );

      expect(iso(result.intervals)).toEqual([
        ['2030-01-07T10:00:00.000Z', '2030-01-07T12:00:00.000Z'],
      ]);
    });

    it('drops intervals starting after the booking horizon and reports the latest start', async () => {
      jest.setSystemTime(new Date('2030-01-01T00:00:00.000Z'));
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '10:00:00',
        }),
        createMockSchedule({
          dayOfWeek: DayOfWeek.TUESDAY,
          startTime: '09:00:00',
          endTime: '10:00:00',
        }),
      ]);

      const result = await service.computeFreeIntervals(
        CALENDAR_ID,
        TIMEZONE,
        new Date('2030-01-07T00:00:00.000Z'),
        new Date('2030-01-08T00:00:00.000Z'),
        [],
        { ...DEFAULT_POLICY, maxAdvanceBookingDays: 6 },
      );

      expect(iso(result.intervals)).toEqual([
        ['2030-01-07T09:00:00.000Z', '2030-01-07T10:00:00.000Z'],
      ]);
      expect(result.latestStart?.toISOString()).toBe('2030-01-07T23:59:59.000Z');
    });

    it('handles the daylight saving switch in the calendar timezone', async () => {
      scheduleRepo.find!.mockResolvedValue([
        createMockSchedule({
          dayOfWeek: DayOfWeek.SATURDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
        createMockSchedule({
          dayOfWeek: DayOfWeek.SUNDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ]);

      const result = await service.computeFreeIntervals(
        CALENDAR_ID,
        'Europe/Berlin',
        new Date('2030-03-30T00:00:00.000Z'),
        new Date('2030-03-31T00:00:00.000Z'),
        [],
        DEFAULT_POLICY,
      );

      expect(iso(result.intervals)).toEqual([
        ['2030-03-30T08:00:00.000Z', '2030-03-30T16:00:00.000Z'],
        ['2030-03-31T07:00:00.000Z', '2030-03-31T15:00:00.000Z'],
      ]);
    });
  });
});
