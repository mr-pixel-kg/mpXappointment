import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  createMockRepository,
  createMockQueryBuilder,
  type MockRepository,
  type MockQueryBuilder,
} from '../../test/mocks';
import { PluginIdEnum } from '../plugins/constants/plugin.constants';
import type { AvailableWindow } from '../plugins/infrastructure/interfaces/data-provider.interface';
import { createMockCalendar, resetCalendarFactory } from '../../test/factories/calendar.factory';
import {
  createMockAppointment,
  resetAppointmentFactory,
} from '../../test/factories/appointment.factory';
import {
  createMockCalendarForm,
  resetCalendarFormFactory,
} from '../../test/factories/calendar-form.factory';
import {
  createMockSchedule,
  resetAvailabilityScheduleFactory,
} from '../../test/factories/availability-schedule.factory';
import {
  createMockOverride,
  resetAvailabilityOverrideFactory,
} from '../../test/factories/availability-override.factory';
import {
  resetOrganizationFactory,
  createMockOrganization,
} from '../../test/factories/organization.factory';
import { Appointment } from '../appointments/entities/appointment.entity';
import { AppointmentStatus } from '../appointments/enums/appointment-status.enum';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import type { ResolvedSchedulingPolicy } from '../calendars/utils/resolve-scheduling-policy';
import { AvailabilityOverride } from './entities/availability-override.entity';
import { AvailabilitySchedule } from './entities/availability-schedule.entity';
import { AvailabilityOverrideTimeKind } from './enums/availability-override-time-kind.enum';
import { DayOfWeek } from './enums/day-of-week.enum';
import { AvailabilityComputationService } from './services/availability-computation.service';
import { AvailabilityOverrideService } from './services/availability-override.service';
import { AvailabilityScheduleService } from './services/availability-schedule.service';
import { CalendarAvailabilityService } from './calendar-availability.service';

const DEFAULT_POLICY: ResolvedSchedulingPolicy = {
  bufferBeforeMin: 0,
  bufferAfterMin: 0,
  minBookingNoticeMin: 0,
  maxAdvanceBookingDays: null,
  allowCancellation: true,
  cancellationCutoffMin: null,
};

describe('CalendarAvailabilityService', () => {
  let service: CalendarAvailabilityService;
  let appointmentRepo: MockRepository<Appointment>;
  let calendarRepo: MockRepository<Calendar>;
  let calendarFormRepo: MockRepository<CalendarForm>;
  let scheduleRepo: MockRepository<AvailabilitySchedule>;
  let overrideRepo: MockRepository<AvailabilityOverride>;
  let mockScheduleService: jest.Mocked<
    Pick<
      AvailabilityScheduleService,
      'getSchedules' | 'createSchedule' | 'bulkSetSchedules' | 'deleteSchedule'
    >
  >;
  let mockOverrideService: jest.Mocked<
    Pick<
      AvailabilityOverrideService,
      | 'getOverrides'
      | 'createOverride'
      | 'updateOverride'
      | 'deleteOverride'
      | 'getOverridesInRange'
    >
  >;
  let mockComputationService: jest.Mocked<
    Pick<
      AvailabilityComputationService,
      | 'computeAvailableSlots'
      | 'computeDayAvailability'
      | 'getSchedules'
      | 'getExternalBusySlots'
      | 'getExternalAvailableWindows'
      | 'getExternalBusySlotsAllowingFailure'
      | 'getExternalAvailableWindowsAllowingFailure'
      | 'computeHorizonEnd'
      | 'expandBusyByBuffers'
      | 'conflictWindowForCandidate'
    >
  >;
  let appointmentQueryBuilder: MockQueryBuilder<Appointment>;

  const CALENDAR_ID = 'calendar-1';
  const ORG_ID = 'org-1';
  const TIMEZONE = 'UTC';

  beforeEach(async () => {
    resetCalendarFactory();
    resetAppointmentFactory();
    resetCalendarFormFactory();
    resetAvailabilityScheduleFactory();
    resetAvailabilityOverrideFactory();
    resetOrganizationFactory();

    appointmentRepo = createMockRepository<Appointment>();
    calendarRepo = createMockRepository<Calendar>();
    calendarFormRepo = createMockRepository<CalendarForm>();
    scheduleRepo = createMockRepository<AvailabilitySchedule>();
    overrideRepo = createMockRepository<AvailabilityOverride>();

    appointmentQueryBuilder = createMockQueryBuilder<Appointment>();
    appointmentRepo.createQueryBuilder!.mockReturnValue(appointmentQueryBuilder);

    mockScheduleService = {
      getSchedules: jest.fn().mockResolvedValue([]),
      createSchedule: jest.fn(),
      bulkSetSchedules: jest.fn(),
      deleteSchedule: jest.fn(),
    };

    mockOverrideService = {
      getOverrides: jest.fn().mockResolvedValue([]),
      createOverride: jest.fn(),
      updateOverride: jest.fn(),
      deleteOverride: jest.fn(),
      getOverridesInRange: jest.fn().mockResolvedValue([]),
    };

    mockComputationService = {
      computeAvailableSlots: jest.fn().mockResolvedValue([]),
      computeDayAvailability: jest.fn().mockResolvedValue([]),
      getSchedules: jest.fn().mockResolvedValue([]),
      getExternalBusySlots: jest.fn().mockResolvedValue([]),
      getExternalAvailableWindows: jest.fn().mockResolvedValue([]),
      getExternalBusySlotsAllowingFailure: jest.fn(),
      getExternalAvailableWindowsAllowingFailure: jest.fn(),
      computeHorizonEnd: jest.fn().mockReturnValue(null),
      expandBusyByBuffers: jest.fn().mockImplementation((slots: unknown) => slots),
      conflictWindowForCandidate: jest
        .fn()
        .mockImplementation((start: Date, end: Date, policy: ResolvedSchedulingPolicy) => ({
          start: new Date(start.getTime() - policy.bufferAfterMin * 60_000),
          end: new Date(end.getTime() + policy.bufferBeforeMin * 60_000),
        })),
    };

    mockComputationService.getExternalBusySlotsAllowingFailure.mockImplementation(
      async (...args) => ({
        items: await mockComputationService.getExternalBusySlots(...args),
        failures: [],
      }),
    );

    mockComputationService.getExternalAvailableWindowsAllowingFailure.mockImplementation(
      async (...args) => ({
        items: (await mockComputationService.getExternalAvailableWindows(
          ...args,
        )) as AvailableWindow[],
        failures: [],
      }),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarAvailabilityService,
        {
          provide: getRepositoryToken(Appointment),
          useValue: appointmentRepo,
        },
        {
          provide: getRepositoryToken(Calendar),
          useValue: calendarRepo,
        },
        {
          provide: getRepositoryToken(CalendarForm),
          useValue: calendarFormRepo,
        },
        {
          provide: getRepositoryToken(AvailabilitySchedule),
          useValue: scheduleRepo,
        },
        {
          provide: getRepositoryToken(AvailabilityOverride),
          useValue: overrideRepo,
        },
        {
          provide: AvailabilityScheduleService,
          useValue: mockScheduleService,
        },
        {
          provide: AvailabilityOverrideService,
          useValue: mockOverrideService,
        },
        {
          provide: AvailabilityComputationService,
          useValue: mockComputationService,
        },
      ],
    }).compile();

    service = module.get<CalendarAvailabilityService>(CalendarAvailabilityService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getAvailableSlots', () => {
    it('should combine booked and external busy slots', async () => {
      const start = new Date('2030-01-07T00:00:00.000Z');
      const end = new Date('2030-01-07T23:59:59.999Z');

      const bookedAppointment = createMockAppointment({
        start: new Date('2030-01-07T10:00:00.000Z'),
        end: new Date('2030-01-07T10:30:00.000Z'),
        status: AppointmentStatus.CONFIRMED,
      });

      appointmentQueryBuilder.getMany!.mockResolvedValue([bookedAppointment]);

      const externalBusy = [
        {
          start: new Date('2030-01-07T14:00:00.000Z'),
          end: new Date('2030-01-07T15:00:00.000Z'),
        },
      ];
      mockComputationService.getExternalBusySlots.mockResolvedValue(externalBusy);

      const expectedSlots = [
        {
          date: '2030-01-07',
          start: new Date('2030-01-07T09:00:00.000Z'),
          end: new Date('2030-01-07T09:30:00.000Z'),
        },
      ];
      mockComputationService.computeAvailableSlots.mockResolvedValue(expectedSlots);

      const result = await service.getAvailableSlots({
        calendarId: CALENDAR_ID,
        organizationId: ORG_ID,
        timezone: TIMEZONE,
        startDate: start,
        endDate: end,
        policy: DEFAULT_POLICY,
      });

      expect(mockComputationService.computeAvailableSlots).toHaveBeenCalledWith(
        CALENDAR_ID,
        TIMEZONE,
        expect.any(Date),
        expect.any(Date),
        30,
        expect.arrayContaining([
          expect.objectContaining({
            start: bookedAppointment.start,
            end: bookedAppointment.end,
          }),
          expect.objectContaining({
            start: externalBusy[0].start,
            end: externalBusy[0].end,
          }),
        ]),
        DEFAULT_POLICY,
        [],
      );
      expect(result).toEqual(expectedSlots);
    });

    it('should exclude cancelled appointments from busy slots', async () => {
      const start = new Date('2030-01-07T00:00:00.000Z');
      const end = new Date('2030-01-07T23:59:59.999Z');

      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);
      mockComputationService.computeAvailableSlots.mockResolvedValue([]);

      await service.getAvailableSlots({
        calendarId: CALENDAR_ID,
        organizationId: ORG_ID,
        timezone: TIMEZONE,
        startDate: start,
        endDate: end,
        policy: DEFAULT_POLICY,
      });

      expect(appointmentQueryBuilder.andWhere).toHaveBeenCalledWith(
        'appointment.status != :cancelled',
        { cancelled: AppointmentStatus.CANCELLED },
      );
    });

    it('should pass excludeAppointmentId to query builder', async () => {
      const start = new Date('2030-01-07T00:00:00.000Z');
      const end = new Date('2030-01-07T23:59:59.999Z');
      const excludeId = 'appointment-to-exclude';

      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);
      mockComputationService.computeAvailableSlots.mockResolvedValue([]);

      await service.getAvailableSlots({
        calendarId: CALENDAR_ID,
        organizationId: ORG_ID,
        timezone: TIMEZONE,
        startDate: start,
        endDate: end,
        excludeAppointmentId: excludeId,
        policy: DEFAULT_POLICY,
      });

      expect(appointmentQueryBuilder.andWhere).toHaveBeenCalledWith(
        'appointment.id != :excludeId',
        { excludeId },
      );
    });
  });

  describe('isSlotAvailable', () => {
    const slotStart = new Date('2030-01-07T09:00:00.000Z');
    const slotEnd = new Date('2030-01-07T09:30:00.000Z');

    const defaultOptions = {
      calendarId: CALENDAR_ID,
      organizationId: ORG_ID,
      timezone: TIMEZONE,
      start: slotStart,
      end: slotEnd,
      policy: DEFAULT_POLICY,
    };

    describe('external available windows', () => {
      beforeEach(() => {
        appointmentQueryBuilder.getOne!.mockResolvedValue(null);
        mockOverrideService.getOverridesInRange.mockResolvedValue([]);
        scheduleRepo.find!.mockResolvedValue([]);
        mockComputationService.getExternalBusySlots.mockResolvedValue([]);
      });

      it('allows booking inside a containing window even with no schedule', async () => {
        mockComputationService.getExternalAvailableWindows.mockResolvedValue([
          {
            start: new Date('2030-01-07T08:00:00.000Z'),
            end: new Date('2030-01-07T12:00:00.000Z'),
          },
        ]);

        await expect(service.isSlotAvailable(defaultOptions)).resolves.toEqual({
          available: true,
        });
      });

      it('does not allow booking when the window only partially covers the slot', async () => {
        mockComputationService.getExternalAvailableWindows.mockResolvedValue([
          {
            start: new Date('2030-01-07T09:15:00.000Z'),
            end: new Date('2030-01-07T12:00:00.000Z'),
          },
        ]);

        const result = await service.isSlotAvailable(defaultOptions);

        expect(result.available).toBe(false);
        expect(result.reason).toBe('outside_schedule');
      });

      it('still blocks when a local unavailable override overlaps', async () => {
        mockOverrideService.getOverridesInRange.mockResolvedValue([
          createMockOverride({
            isAvailable: false,
            startAt: '2030-01-07T09:00:00',
            endAt: '2030-01-07T10:00:00',
          }),
        ]);
        mockComputationService.getExternalAvailableWindows.mockResolvedValue([
          {
            start: new Date('2030-01-07T08:00:00.000Z'),
            end: new Date('2030-01-07T12:00:00.000Z'),
          },
        ]);

        const result = await service.isSlotAvailable(defaultOptions);

        expect(result.available).toBe(false);
        expect(result.reason).toBe('blocked_by_override');
      });

      it('still blocks when an external busy event overlaps the window', async () => {
        mockComputationService.getExternalAvailableWindows.mockResolvedValue([
          {
            start: new Date('2030-01-07T08:00:00.000Z'),
            end: new Date('2030-01-07T12:00:00.000Z'),
          },
        ]);
        mockComputationService.getExternalBusySlots.mockResolvedValue([
          {
            start: new Date('2030-01-07T09:00:00.000Z'),
            end: new Date('2030-01-07T09:30:00.000Z'),
          },
        ]);

        const result = await service.isSlotAvailable(defaultOptions);

        expect(result.available).toBe(false);
        expect(result.reason).toBe('external_conflict');
      });

      it('fails closed when the provider fails instead of allowing the booking', async () => {
        mockComputationService.getExternalAvailableWindows.mockRejectedValue(
          new Error('graph down'),
        );

        const result = await service.isSlotAvailable(defaultOptions);

        expect(result.available).toBe(false);
        expect(result.reason).toBe('external_check_failed');
      });
    });

    it('should return available true when no conflicts', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      mockOverrideService.getOverridesInRange.mockResolvedValue([]);

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '17:00:00',
      });
      scheduleRepo.find!.mockResolvedValue([schedule]);

      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result).toEqual({ available: true });
    });

    it('should keep buffer-after behind and buffer-before ahead of existing appointments', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '00:00:00',
        endTime: '23:59:00',
      });
      scheduleRepo.find!.mockResolvedValue([schedule]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      await service.isSlotAvailable({
        ...defaultOptions,
        policy: { ...DEFAULT_POLICY, bufferBeforeMin: 30, bufferAfterMin: 15 },
      });

      const startCall = appointmentQueryBuilder.andWhere!.mock.calls.find(
        (call) => call[0] === 'appointment.end > :start',
      );
      const endCall = appointmentQueryBuilder.andWhere!.mock.calls.find(
        (call) => call[0] === 'appointment.start < :end',
      );

      expect((startCall![1] as { start: Date }).start).toEqual(
        new Date(slotStart.getTime() - 15 * 60_000),
      );
      expect((endCall![1] as { end: Date }).end).toEqual(new Date(slotEnd.getTime() + 30 * 60_000));
    });

    it('should return outside_booking_window when the slot is before minBookingNoticeMin', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2030-01-07T08:30:00.000Z'));

      try {
        const result = await service.isSlotAvailable({
          ...defaultOptions,
          policy: { ...DEFAULT_POLICY, minBookingNoticeMin: 120 },
        });

        expect(result.available).toBe(false);
        expect(result.reason).toBe('outside_booking_window');
        expect(appointmentQueryBuilder.getOne).not.toHaveBeenCalled();
      } finally {
        jest.useRealTimers();
      }
    });

    it('should return outside_booking_window when the slot is beyond maxAdvanceBookingDays', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2030-01-01T00:00:00.000Z'));
      mockComputationService.computeHorizonEnd.mockReturnValue(
        new Date('2030-01-03T23:59:59.000Z'),
      );

      try {
        const result = await service.isSlotAvailable({
          ...defaultOptions,
          policy: { ...DEFAULT_POLICY, maxAdvanceBookingDays: 2 },
        });

        expect(result.available).toBe(false);
        expect(result.reason).toBe('outside_booking_window');
        expect(appointmentQueryBuilder.getOne).not.toHaveBeenCalled();
      } finally {
        jest.useRealTimers();
      }
    });

    it('should return available false with reason existing_appointment', async () => {
      const conflicting = createMockAppointment({
        start: new Date('2030-01-07T09:00:00.000Z'),
        end: new Date('2030-01-07T09:30:00.000Z'),
        status: AppointmentStatus.CONFIRMED,
      });

      appointmentQueryBuilder.getOne!.mockResolvedValue(conflicting);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('existing_appointment');
      expect(result.conflictingSlot).toBeDefined();
      expect(result.conflictingSlot!.source).toBe('appointment');
    });

    it('should return available false with reason blocked_by_override', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      const blockingOverride = createMockOverride({
        startAt: '2030-01-07T09:00:00',
        endAt: '2030-01-07T10:00:00',
        isAvailable: false,
      });
      mockOverrideService.getOverridesInRange.mockResolvedValue([blockingOverride]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('blocked_by_override');
    });

    it('should block a slot covered by an all-day override', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      const blockingOverride = createMockOverride({
        timeKind: AvailabilityOverrideTimeKind.ALL_DAY,
        startAt: null,
        endAt: null,
        startDate: '2030-01-07',
        endDate: '2030-01-08',
        isAvailable: false,
      });
      mockOverrideService.getOverridesInRange.mockResolvedValue([blockingOverride]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('blocked_by_override');
      expect(result.conflictingSlot).toBeDefined();
      expect(result.conflictingSlot!.source).toBe('override');
    });

    it('should not block a slot on the exclusive end day of an all-day override', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      const blockingOverride = createMockOverride({
        timeKind: AvailabilityOverrideTimeKind.ALL_DAY,
        startAt: null,
        endAt: null,
        startDate: '2030-01-05',
        endDate: '2030-01-07',
        isAvailable: false,
      });
      mockOverrideService.getOverridesInRange.mockResolvedValue([blockingOverride]);

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '17:00:00',
      });
      scheduleRepo.find!.mockResolvedValue([schedule]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(true);
    });

    it('should detect blocking override when entity returns Date objects (pg runtime shape)', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      const blockingOverride = createMockOverride({
        startAt: new Date(2030, 0, 7, 9, 0, 0) as unknown as string,
        endAt: new Date(2030, 0, 7, 10, 0, 0) as unknown as string,
        isAvailable: false,
      });
      mockOverrideService.getOverridesInRange.mockResolvedValue([blockingOverride]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('blocked_by_override');
    });

    it('should return available false with reason outside_schedule when no schedules exist', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      mockOverrideService.getOverridesInRange.mockResolvedValue([]);

      scheduleRepo.find!.mockResolvedValue([]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('outside_schedule');
    });

    it('should return available false with reason outside_schedule when outside schedule window', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      mockOverrideService.getOverridesInRange.mockResolvedValue([]);

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '14:00:00',
        endTime: '17:00:00',
      });
      scheduleRepo.find!.mockResolvedValue([schedule]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('outside_schedule');
    });

    it('should return available false with reason external_conflict', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      mockOverrideService.getOverridesInRange.mockResolvedValue([]);

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '17:00:00',
      });
      scheduleRepo.find!.mockResolvedValue([schedule]);

      mockComputationService.getExternalBusySlots.mockResolvedValue([
        {
          start: new Date('2030-01-07T09:00:00.000Z'),
          end: new Date('2030-01-07T09:30:00.000Z'),
        },
      ]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('external_conflict');
      expect(result.conflictingSlot!.source).toBe('external_calendar');
    });

    it('should allow available override to bypass schedule check', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      const availableOverride = createMockOverride({
        startAt: '2030-01-07T09:00:00',
        endAt: '2030-01-07T10:00:00',
        isAvailable: true,
      });
      mockOverrideService.getOverridesInRange.mockResolvedValue([availableOverride]);

      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSlotAvailable(defaultOptions);

      expect(result.available).toBe(true);

      expect(scheduleRepo.find).not.toHaveBeenCalled();
    });

    it('should respect excludeAppointmentId parameter', async () => {
      const excludeId = 'appointment-to-exclude';

      appointmentQueryBuilder.getOne!.mockResolvedValue(null);

      mockOverrideService.getOverridesInRange.mockResolvedValue([]);

      const schedule = createMockSchedule({
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00:00',
        endTime: '17:00:00',
      });
      scheduleRepo.find!.mockResolvedValue([schedule]);

      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSlotAvailable({
        ...defaultOptions,
        excludeAppointmentId: excludeId,
      });

      expect(result.available).toBe(true);
      expect(appointmentQueryBuilder.andWhere).toHaveBeenCalledWith(
        'appointment.id != :excludeId',
        { excludeId },
      );
    });
  });

  describe('isSpanAvailable', () => {
    const spanStart = new Date('2030-01-07T09:00:00.000Z');
    const spanEnd = new Date('2030-01-11T17:00:00.000Z');

    const weekdaySchedules = [
      DayOfWeek.MONDAY,
      DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY,
      DayOfWeek.THURSDAY,
      DayOfWeek.FRIDAY,
    ].map((dayOfWeek) =>
      createMockSchedule({ dayOfWeek, startTime: '09:00:00', endTime: '17:00:00' }),
    );

    const defaultOptions = {
      calendarId: CALENDAR_ID,
      organizationId: ORG_ID,
      timezone: TIMEZONE,
      start: spanStart,
      end: spanEnd,
      policy: DEFAULT_POLICY,
    };

    it('should reject a span that crosses a gap between two available overrides', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-05T00:00:00',
          endAt: '2030-01-08T23:59:00',
          isAvailable: true,
        }),
        createMockOverride({
          startAt: '2030-01-10T00:00:00',
          endAt: '2030-01-14T23:59:00',
          isAvailable: true,
        }),
      ]);
      scheduleRepo.find!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSpanAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('outside_schedule');
    });

    it('should allow a span covered by an available override with no weekly schedule', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-01T00:00:00',
          endAt: '2030-02-28T23:59:00',
          isAvailable: true,
        }),
      ]);
      scheduleRepo.find!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSpanAvailable(defaultOptions);

      expect(result.available).toBe(true);
    });

    it('should return available true for a free Monday-Friday span', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSpanAvailable(defaultOptions);

      expect(result).toEqual({ available: true });
    });

    it('should return existing_appointment for a conflict on an interior day', async () => {
      const conflicting = createMockAppointment({
        start: new Date('2030-01-09T10:00:00.000Z'),
        end: new Date('2030-01-09T11:00:00.000Z'),
        status: AppointmentStatus.CONFIRMED,
      });
      appointmentQueryBuilder.getOne!.mockResolvedValue(conflicting);

      const result = await service.isSpanAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('existing_appointment');
    });

    it('should return blocked_by_override for a blocking override inside the span', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-09T00:00:00',
          endAt: '2030-01-09T23:59:59',
          isAvailable: false,
        }),
      ]);

      const result = await service.isSpanAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('blocked_by_override');
    });

    it('should return outside_schedule when the span starts before the first window', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);

      const result = await service.isSpanAvailable({
        ...defaultOptions,
        start: new Date('2030-01-07T08:00:00.000Z'),
      });

      expect(result.available).toBe(false);
      expect(result.reason).toBe('outside_schedule');
    });

    it('should return outside_schedule when the span ends after the last window', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);

      const result = await service.isSpanAvailable({
        ...defaultOptions,
        end: new Date('2030-01-11T18:00:00.000Z'),
      });

      expect(result.available).toBe(false);
      expect(result.reason).toBe('outside_schedule');
    });

    it('should return outside_schedule when the span ends on an unscheduled day', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);

      const result = await service.isSpanAvailable({
        ...defaultOptions,
        end: new Date('2030-01-12T12:00:00.000Z'),
      });

      expect(result.available).toBe(false);
      expect(result.reason).toBe('outside_schedule');
    });

    it('should return outside_booking_window when the span starts beyond the horizon', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2030-01-01T00:00:00.000Z'));
      mockComputationService.computeHorizonEnd.mockReturnValue(
        new Date('2030-01-03T23:59:59.000Z'),
      );

      try {
        const result = await service.isSpanAvailable({
          ...defaultOptions,
          policy: { ...DEFAULT_POLICY, maxAdvanceBookingDays: 2 },
        });

        expect(result.available).toBe(false);
        expect(result.reason).toBe('outside_booking_window');
      } finally {
        jest.useRealTimers();
      }
    });

    it('should allow an available override covering the span to bypass the schedule check', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([
        createMockOverride({
          startAt: '2030-01-07T00:00:00',
          endAt: '2030-01-11T23:59:59',
          isAvailable: true,
        }),
      ]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSpanAvailable(defaultOptions);

      expect(result.available).toBe(true);
      expect(scheduleRepo.find).not.toHaveBeenCalled();
    });

    it('should return external_conflict when an external event overlaps an interior day', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      mockComputationService.getExternalBusySlots.mockResolvedValue([
        {
          start: new Date('2030-01-09T10:00:00.000Z'),
          end: new Date('2030-01-09T11:00:00.000Z'),
        },
      ]);

      const result = await service.isSpanAvailable(defaultOptions);

      expect(result.available).toBe(false);
      expect(result.reason).toBe('external_conflict');
      expect(result.conflictingSlot?.source).toBe('external_calendar');
    });

    it('should widen the span conflict window by the configured buffers', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      await service.isSpanAvailable({
        ...defaultOptions,
        policy: { ...DEFAULT_POLICY, bufferBeforeMin: 30, bufferAfterMin: 45 },
      });

      expect(appointmentQueryBuilder.andWhere).toHaveBeenCalledWith('appointment.start < :end', {
        end: new Date('2030-01-11T17:30:00.000Z'),
      });
      expect(appointmentQueryBuilder.andWhere).toHaveBeenCalledWith('appointment.end > :start', {
        start: new Date('2030-01-07T08:15:00.000Z'),
      });
    });

    it('should exclude the appointment being rescheduled from span conflicts', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSpanAvailable({
        ...defaultOptions,
        excludeAppointmentId: 'appointment-1',
      });

      expect(result.available).toBe(true);
      expect(appointmentQueryBuilder.andWhere).toHaveBeenCalledWith(
        'appointment.id != :excludeId',
        { excludeId: 'appointment-1' },
      );
    });

    it('should resolve span schedule windows in the calendar timezone', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const berlinResult = await service.isSpanAvailable({
        ...defaultOptions,
        timezone: 'Europe/Berlin',
        start: new Date('2030-01-07T08:00:00.000Z'),
        end: new Date('2030-01-11T16:00:00.000Z'),
      });

      expect(berlinResult.available).toBe(true);

      const utcInterpretedResult = await service.isSpanAvailable({
        ...defaultOptions,
        timezone: 'Europe/Berlin',
        start: new Date('2030-01-07T07:00:00.000Z'),
        end: new Date('2030-01-11T16:00:00.000Z'),
      });

      expect(utcInterpretedResult.available).toBe(false);
      expect(utcInterpretedResult.reason).toBe('outside_schedule');
    });

    it('should reject a span whose start day has no schedule coverage', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSpanAvailable({
        ...defaultOptions,
        start: new Date('2030-01-06T09:00:00.000Z'),
      });

      expect(result.available).toBe(false);
      expect(result.reason).toBe('outside_schedule');
    });

    it('should accept a span that starts and ends exactly on the window bounds', async () => {
      appointmentQueryBuilder.getOne!.mockResolvedValue(null);
      mockOverrideService.getOverridesInRange.mockResolvedValue([]);
      scheduleRepo.find!.mockResolvedValue(weekdaySchedules);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);

      const result = await service.isSpanAvailable({
        ...defaultOptions,
        start: new Date('2030-01-07T09:00:00.000Z'),
        end: new Date('2030-01-11T17:00:00.000Z'),
      });

      expect(result.available).toBe(true);
    });
  });

  describe('isMultiDaySpan', () => {
    it('should return false for a same-day interval', () => {
      expect(
        service.isMultiDaySpan(
          new Date('2030-01-07T09:00:00.000Z'),
          new Date('2030-01-07T17:00:00.000Z'),
          'UTC',
        ),
      ).toBe(false);
    });

    it('should return true for a multi-day interval', () => {
      expect(
        service.isMultiDaySpan(
          new Date('2030-01-07T09:00:00.000Z'),
          new Date('2030-01-11T17:00:00.000Z'),
          'UTC',
        ),
      ).toBe(true);
    });

    it('should compare dates in the calendar timezone', () => {
      const start = new Date('2030-01-07T23:30:00.000Z');
      const end = new Date('2030-01-08T00:30:00.000Z');

      expect(service.isMultiDaySpan(start, end, 'UTC')).toBe(true);
      expect(service.isMultiDaySpan(start, end, 'America/New_York')).toBe(false);
    });
  });

  describe('isFullDaySpan', () => {
    const fullDayOptions = (start: Date, end: Date) => ({
      calendarId: CALENDAR_ID,
      organizationId: ORG_ID,
      timezone: TIMEZONE,
      start,
      end,
      policy: DEFAULT_POLICY,
    });

    const SPAN_START = new Date('2030-01-07T00:00:00.000Z');
    const SPAN_END = new Date('2030-01-09T00:00:00.000Z');

    const day = (date: string, windowStart: Date | null, windowEnd: Date | null) => ({
      date,
      hasSchedule: windowStart !== null,
      available: windowStart !== null,
      startAllowed: windowStart !== null,
      windowStart,
      windowEnd,
    });

    const primeSpan = (days: ReturnType<typeof day>[]) => {
      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);
      mockComputationService.computeDayAvailability.mockResolvedValue(days);
    };

    it('should return true when every scheduled day is fully covered by the span', async () => {
      primeSpan([
        day('2030-01-07', SPAN_START, new Date('2030-01-08T00:00:00.000Z')),
        day('2030-01-08', new Date('2030-01-08T00:00:00.000Z'), SPAN_END),
      ]);

      expect(await service.isFullDaySpan(fullDayOptions(SPAN_START, SPAN_END))).toBe(true);
    });

    it('should return false when the span starts after the first available window', async () => {
      primeSpan([
        day(
          '2030-01-07',
          new Date('2030-01-07T09:00:00.000Z'),
          new Date('2030-01-08T00:00:00.000Z'),
        ),
        day('2030-01-08', new Date('2030-01-08T00:00:00.000Z'), SPAN_END),
      ]);

      expect(await service.isFullDaySpan(fullDayOptions(SPAN_START, SPAN_END))).toBe(false);
    });

    it('should return false when the span ends before the last available window', async () => {
      primeSpan([
        day('2030-01-07', SPAN_START, new Date('2030-01-08T00:00:00.000Z')),
        day(
          '2030-01-08',
          new Date('2030-01-08T00:00:00.000Z'),
          new Date('2030-01-09T17:00:00.000Z'),
        ),
      ]);

      expect(await service.isFullDaySpan(fullDayOptions(SPAN_START, SPAN_END))).toBe(false);
    });

    it('should return false when a scheduled day within the span is unavailable', async () => {
      primeSpan([
        day('2030-01-07', SPAN_START, new Date('2030-01-08T00:00:00.000Z')),
        {
          ...day('2030-01-08', new Date('2030-01-08T00:00:00.000Z'), SPAN_END),
          available: false,
        },
      ]);

      expect(await service.isFullDaySpan(fullDayOptions(SPAN_START, SPAN_END))).toBe(false);
    });

    it('should return false when no day in the span has a schedule', async () => {
      primeSpan([day('2030-01-07', null, null), day('2030-01-08', null, null)]);

      expect(await service.isFullDaySpan(fullDayOptions(SPAN_START, SPAN_END))).toBe(false);
    });

    it('should return false for a single-day span without computing availability', async () => {
      const result = await service.isFullDaySpan(
        fullDayOptions(new Date('2030-01-07T09:00:00.000Z'), new Date('2030-01-07T17:00:00.000Z')),
      );

      expect(result).toBe(false);
      expect(mockComputationService.computeDayAvailability).not.toHaveBeenCalled();
    });
  });

  describe('getPublicDayAvailability', () => {
    it('should return per-day availability with ISO window bounds', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        name: 'Test Calendar',
        slug: 'test-calendar',
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar,
        isActive: true,
      });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);
      mockComputationService.computeDayAvailability.mockResolvedValue([
        {
          date: '2030-01-07',
          hasSchedule: true,
          available: true,
          startAllowed: true,
          windowStart: new Date('2030-01-07T09:00:00.000Z'),
          windowEnd: new Date('2030-01-07T17:00:00.000Z'),
        },
        {
          date: '2030-01-08',
          hasSchedule: false,
          available: false,
          startAllowed: false,
          windowStart: null,
          windowEnd: null,
        },
      ]);

      const result = await service.getPublicDayAvailability('cf-1', {
        startDate: '2030-01-07',
        endDate: '2030-04-07',
      });

      expect(result.calendar).toEqual({
        id: CALENDAR_ID,
        name: 'Test Calendar',
        slug: 'test-calendar',
      });
      expect(result.days).toEqual([
        {
          date: '2030-01-07',
          hasSchedule: true,
          available: true,
          startAllowed: true,
          windowStart: '2030-01-07T09:00:00.000Z',
          windowEnd: '2030-01-07T17:00:00.000Z',
        },
        {
          date: '2030-01-08',
          hasSchedule: false,
          available: false,
          startAllowed: false,
          windowStart: null,
          windowEnd: null,
        },
      ]);
      expect(result.policy).toBeDefined();
    });

    it('covers the whole final day when fetching external busy times', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({ id: 'cf-1', calendar, isActive: true });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.computeDayAvailability.mockResolvedValue([]);

      await service.getPublicDayAvailability('cf-1', {
        startDate: '2030-01-07',
        endDate: '2030-01-09',
      });

      const [, , rangeStart, rangeEnd] =
        mockComputationService.getExternalBusySlotsAllowingFailure.mock.calls[0];

      expect(rangeStart.toISOString()).toBe('2030-01-07T00:00:00.000Z');
      expect(rangeEnd.toISOString()).toBe('2030-01-09T23:59:59.999Z');
    });

    it('flags degraded external data when a provider fails', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({ id: 'cf-1', calendar, isActive: true });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.computeDayAvailability.mockResolvedValue([]);
      mockComputationService.getExternalBusySlotsAllowingFailure.mockResolvedValue({
        items: [],
        failures: [{ pluginId: PluginIdEnum.MICROSOFT_CALENDAR, error: new Error('graph down') }],
      });

      const result = await service.getPublicDayAvailability('cf-1', {
        startDate: '2030-01-07',
        endDate: '2030-01-09',
      });

      expect(result.externalDataDegraded).toBe(true);
    });

    it('reports healthy external data when every provider succeeds', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({ id: 'cf-1', calendar, isActive: true });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.computeDayAvailability.mockResolvedValue([]);

      const result = await service.getPublicDayAvailability('cf-1', {
        startDate: '2030-01-07',
        endDate: '2030-01-09',
      });

      expect(result.externalDataDegraded).toBe(false);
    });

    it('should throw BadRequestException for date range exceeding 731 days', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar,
        isActive: true,
      });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);

      await expect(
        service.getPublicDayAvailability('cf-1', {
          startDate: '2030-01-01',
          endDate: '2032-06-01',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should accept a range at the 731 day limit', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({ id: 'cf-1', calendar, isActive: true });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);
      mockComputationService.computeDayAvailability.mockResolvedValue([]);

      await expect(
        service.getPublicDayAvailability('cf-1', {
          startDate: '2030-01-01',
          endDate: '2032-01-01',
        }),
      ).resolves.toBeDefined();
    });

    it('should keep the 31 day limit for the slot availability endpoint', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({ id: 'cf-1', calendar, isActive: true });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);

      await expect(
        service.getPublicAvailability('cf-1', {
          startDate: '2030-01-01',
          endDate: '2030-03-01',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should expand busy times by buffers before computing day availability', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({ id: 'cf-1', calendar, isActive: true });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);
      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);
      mockComputationService.computeDayAvailability.mockResolvedValue([]);

      await service.getPublicDayAvailability('cf-1', {
        startDate: '2030-01-07',
        endDate: '2030-01-14',
      });

      expect(mockComputationService.computeDayAvailability).toHaveBeenCalledWith(
        CALENDAR_ID,
        TIMEZONE,
        expect.any(Date),
        expect.any(Date),
        expect.any(Array),
        expect.objectContaining({ bufferBeforeMin: expect.any(Number) }),
        [],
      );
    });

    it('should throw NotFoundException for a missing calendar form', async () => {
      calendarFormRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.getPublicDayAvailability('missing', {
          startDate: '2030-01-07',
          endDate: '2030-01-14',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject an inverted date range', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({ id: 'cf-1', calendar, isActive: true });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);

      await expect(
        service.getPublicDayAvailability('cf-1', {
          startDate: '2030-01-14',
          endDate: '2030-01-07',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getPublicAvailability', () => {
    it('should return full response with calendar info and slots', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        name: 'Test Calendar',
        slug: 'test-calendar',
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar,
        isActive: true,
      });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);

      const schedules = [
        createMockSchedule({
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      ];
      mockComputationService.getSchedules.mockResolvedValue(schedules);

      const availableSlots = [
        {
          date: '2030-01-07',
          start: new Date('2030-01-07T09:00:00.000Z'),
          end: new Date('2030-01-07T09:30:00.000Z'),
        },
      ];
      appointmentQueryBuilder.getMany!.mockResolvedValue([]);
      mockComputationService.getExternalBusySlots.mockResolvedValue([]);
      mockComputationService.computeAvailableSlots.mockResolvedValue(availableSlots);

      const query = {
        startDate: '2030-01-07',
        endDate: '2030-01-08',
        slotDuration: 30,
      };

      const result = await service.getPublicAvailability('cf-1', query);

      expect(result.calendar).toEqual({
        id: CALENDAR_ID,
        name: 'Test Calendar',
        slug: 'test-calendar',
      });
      expect(result.startDate).toBe('2030-01-07');
      expect(result.endDate).toBe('2030-01-08');
      expect(result.slotDuration).toBe(30);
      expect(result.weeklySchedule).toHaveLength(1);
      expect(result.weeklySchedule[0].dayOfWeek).toBe(DayOfWeek.MONDAY);
      expect(result.availableSlots).toHaveLength(1);
      expect(result.availableSlots[0].date).toBe('2030-01-07');
    });

    it('should throw NotFoundException for missing calendar form', async () => {
      calendarFormRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.getPublicAvailability('nonexistent-cf', {
          startDate: '2030-01-07',
          endDate: '2030-01-08',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for inactive calendar form', async () => {
      const calendar = createMockCalendar({ isActive: true });
      const calendarForm = createMockCalendarForm({
        id: 'cf-inactive',
        calendar,
        isActive: false,
      });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);

      await expect(
        service.getPublicAvailability('cf-inactive', {
          startDate: '2030-01-07',
          endDate: '2030-01-08',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for date range exceeding 31 days', async () => {
      const org = createMockOrganization({ id: ORG_ID });
      const calendar = createMockCalendar({
        id: CALENDAR_ID,
        timezone: TIMEZONE,
        organization: org,
      });
      const calendarForm = createMockCalendarForm({
        id: 'cf-1',
        calendar,
        isActive: true,
      });

      calendarFormRepo.findOne!.mockResolvedValue(calendarForm);

      await expect(
        service.getPublicAvailability('cf-1', {
          startDate: '2030-01-01',
          endDate: '2030-03-01',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('delegation methods', () => {
    it('getSchedules should delegate to scheduleService', async () => {
      const expected = [
        {
          id: 's-1',
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00',
          endTime: '17:00',
          createdAt: new Date(),
        },
      ];
      mockScheduleService.getSchedules.mockResolvedValue(expected);

      const result = await service.getSchedules(CALENDAR_ID);

      expect(mockScheduleService.getSchedules).toHaveBeenCalledWith(CALENDAR_ID);
      expect(result).toEqual(expected);
    });

    it('createSchedule should delegate to scheduleService', async () => {
      const dto = {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00',
        endTime: '17:00',
      };
      const expected = {
        id: 's-1',
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00',
        endTime: '17:00',
        createdAt: new Date(),
      };
      mockScheduleService.createSchedule.mockResolvedValue(expected);

      const result = await service.createSchedule(CALENDAR_ID, 'user-1', dto);

      expect(mockScheduleService.createSchedule).toHaveBeenCalledWith(CALENDAR_ID, 'user-1', dto);
      expect(result).toEqual(expected);
    });

    it('getOverrides should delegate to overrideService', async () => {
      const query = { startDate: '2030-01-01', endDate: '2030-01-31' };
      const expected = [
        {
          id: 'o-1',
          timeKind: AvailabilityOverrideTimeKind.TIMED,
          startAt: '2030-01-07T09:00:00',
          endAt: '2030-01-07T10:00:00',
          startDate: null,
          endDate: null,
          isAvailable: false,
          title: null,
          createdAt: new Date(),
        },
      ];
      mockOverrideService.getOverrides.mockResolvedValue(expected);

      const result = await service.getOverrides(CALENDAR_ID, query);

      expect(mockOverrideService.getOverrides).toHaveBeenCalledWith(CALENDAR_ID, query);
      expect(result).toEqual(expected);
    });

    it('createOverride should delegate to overrideService', async () => {
      const dto = {
        startAt: '2030-01-07T09:00:00',
        endAt: '2030-01-07T10:00:00',
        isAvailable: false,
      };
      const expected = {
        id: 'o-1',
        timeKind: AvailabilityOverrideTimeKind.TIMED,
        startAt: '2030-01-07T09:00:00',
        endAt: '2030-01-07T10:00:00',
        startDate: null,
        endDate: null,
        isAvailable: false,
        title: null,
        createdAt: new Date(),
      };
      mockOverrideService.createOverride.mockResolvedValue(expected);

      const result = await service.createOverride(CALENDAR_ID, 'user-1', dto);

      expect(mockOverrideService.createOverride).toHaveBeenCalledWith(CALENDAR_ID, 'user-1', dto);
      expect(result).toEqual(expected);
    });

    it('deleteSchedule should delegate to scheduleService', async () => {
      mockScheduleService.deleteSchedule.mockResolvedValue(undefined);

      await service.deleteSchedule(CALENDAR_ID, 'schedule-1', 'user-1');

      expect(mockScheduleService.deleteSchedule).toHaveBeenCalledWith(
        CALENDAR_ID,
        'schedule-1',
        'user-1',
      );
    });
  });
});
