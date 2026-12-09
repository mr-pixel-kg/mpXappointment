import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { Appointment } from '../appointments/entities/appointment.entity';
import { AppointmentStatus } from '../appointments/enums/appointment-status.enum';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { PublicAvailabilityQueryDto } from '../calendars/dto/public-availability-query.dto';
import { PublicAvailabilityResponseDto } from '../calendars/dto/public-availability-response.dto';
import {
  PublicDayAvailabilityQueryDto,
  PublicDayAvailabilityResponseDto,
} from '../calendars/dto/public-day-availability.dto';
import {
  ResolvedSchedulingPolicy,
  resolveSchedulingPolicy,
} from '../calendars/utils/resolve-scheduling-policy';
import {
  CreateOverrideDto,
  GetOverridesQueryDto,
  OverrideResponseDto,
  UpdateOverrideDto,
} from './dto/availability-override.dto';
import {
  BulkSetSchedulesDto,
  CreateScheduleDto,
  ScheduleResponseDto,
} from './dto/availability-schedule.dto';
import { AvailabilityOverride } from './entities/availability-override.entity';
import { AvailabilitySchedule } from './entities/availability-schedule.entity';
import { DayOfWeek } from './enums/day-of-week.enum';
import {
  AvailabilityComputationService,
  AvailableSlot,
  BusySlot,
  FreeIntervals,
} from './services/availability-computation.service';
import { AvailabilityOverrideService } from './services/availability-override.service';
import { AvailabilityScheduleService } from './services/availability-schedule.service';
import { overrideNaiveInterval } from './utils/override-interval';

export interface GetAvailableSlotsOptions {
  calendarId: string;
  organizationId: string;
  timezone: string;
  startDate: Date | string;
  endDate: Date | string;
  slotDuration?: number;
  excludeAppointmentId?: string;
  policy: ResolvedSchedulingPolicy;
}

export interface IsSlotAvailableOptions {
  calendarId: string;
  organizationId: string;
  timezone: string;
  start: Date;
  end: Date;
  excludeAppointmentId?: string;
  policy: ResolvedSchedulingPolicy;
}

export type UnavailabilityReason =
  | 'outside_schedule'
  | 'blocked_by_override'
  | 'existing_appointment'
  | 'external_conflict'
  | 'external_check_failed'
  | 'outside_booking_window';

export interface AvailabilityCheckResult {
  available: boolean;
  reason?: UnavailabilityReason;
  conflictingSlot?: {
    start: Date;
    end: Date;
    source: string;
  };
}

@Injectable()
export class CalendarAvailabilityService {
  private static readonly MAX_DATE_RANGE_DAYS = 31;
  private static readonly MAX_DAY_RANGE_DAYS = 731;
  private readonly logger = new Logger(CalendarAvailabilityService.name);

  constructor(
    @InjectRepository(Appointment)
    private readonly appointmentRepository: Repository<Appointment>,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    @InjectRepository(CalendarForm)
    private readonly calendarFormRepository: Repository<CalendarForm>,
    @InjectRepository(AvailabilitySchedule)
    private readonly scheduleRepository: Repository<AvailabilitySchedule>,
    @InjectRepository(AvailabilityOverride)
    private readonly overrideRepository: Repository<AvailabilityOverride>,
    private readonly scheduleService: AvailabilityScheduleService,
    private readonly overrideService: AvailabilityOverrideService,
    private readonly computationService: AvailabilityComputationService,
  ) {}

  async resolvePolicyForCalendar(calendarId: string): Promise<ResolvedSchedulingPolicy> {
    const calendar = await this.calendarRepository.findOne({ where: { id: calendarId } });
    if (!calendar) throw new NotFoundException('Calendar not found');
    return resolveSchedulingPolicy(calendar, null);
  }

  async resolvePolicyForCalendarForm(calendarFormId: string): Promise<ResolvedSchedulingPolicy> {
    const calendarForm = await this.calendarFormRepository.findOne({
      where: { id: calendarFormId },
      relations: ['calendar'],
    });
    if (!calendarForm) throw new NotFoundException('Calendar form not found');
    return resolveSchedulingPolicy(calendarForm.calendar, calendarForm);
  }

  async getSchedules(calendarId: string): Promise<ScheduleResponseDto[]> {
    return this.scheduleService.getSchedules(calendarId);
  }

  async createSchedule(
    calendarId: string,
    userId: string,
    dto: CreateScheduleDto,
  ): Promise<ScheduleResponseDto> {
    return this.scheduleService.createSchedule(calendarId, userId, dto);
  }

  async bulkSetSchedules(
    calendarId: string,
    userId: string,
    dto: BulkSetSchedulesDto,
  ): Promise<ScheduleResponseDto[]> {
    return this.scheduleService.bulkSetSchedules(calendarId, userId, dto);
  }

  async deleteSchedule(calendarId: string, scheduleId: string, userId: string): Promise<void> {
    return this.scheduleService.deleteSchedule(calendarId, scheduleId, userId);
  }

  async getOverrides(
    calendarId: string,
    query: GetOverridesQueryDto,
  ): Promise<OverrideResponseDto[]> {
    return this.overrideService.getOverrides(calendarId, query);
  }

  async createOverride(
    calendarId: string,
    userId: string,
    dto: CreateOverrideDto,
  ): Promise<OverrideResponseDto> {
    return this.overrideService.createOverride(calendarId, userId, dto);
  }

  async updateOverride(
    calendarId: string,
    overrideId: string,
    userId: string,
    dto: UpdateOverrideDto,
  ): Promise<OverrideResponseDto> {
    return this.overrideService.updateOverride(calendarId, overrideId, userId, dto);
  }

  async deleteOverride(calendarId: string, overrideId: string, userId: string): Promise<void> {
    return this.overrideService.deleteOverride(calendarId, overrideId, userId);
  }

  async getAvailableSlots(options: GetAvailableSlotsOptions): Promise<AvailableSlot[]> {
    return (await this.getAvailableSlotsWithStatus(options)).slots;
  }

  async getAvailableSlotsWithStatus(
    options: GetAvailableSlotsOptions,
  ): Promise<{ slots: AvailableSlot[]; externalDataDegraded: boolean }> {
    const {
      calendarId,
      organizationId,
      timezone,
      startDate,
      endDate,
      slotDuration = 30,
      excludeAppointmentId,
      policy,
    } = options;

    const rangeStart = new Date(startDate);
    const rangeEnd = new Date(endDate);

    const externalRangeStart = this.toRangeStart(rangeStart);
    const externalRangeEnd = this.toRangeEnd(rangeEnd);

    const appointments = await this.getBookedAppointments(
      calendarId,
      rangeStart,
      rangeEnd,
      excludeAppointmentId,
    );

    const [busyResult, windowResult] = await Promise.all([
      this.computationService.getExternalBusySlotsAllowingFailure(
        organizationId,
        calendarId,
        externalRangeStart,
        externalRangeEnd,
      ),
      this.computationService.getExternalAvailableWindowsAllowingFailure(
        organizationId,
        calendarId,
        externalRangeStart,
        externalRangeEnd,
      ),
    ]);

    const externalBusySlots = busyResult.items;
    const externalAvailableWindows = windowResult.items;

    const allBusyTimes = this.combineBookedAndExternal(appointments, externalBusySlots, policy);

    const slots = await this.computationService.computeAvailableSlots(
      calendarId,
      timezone,
      rangeStart,
      rangeEnd,
      slotDuration,
      allBusyTimes,
      policy,
      externalAvailableWindows,
    );

    return {
      slots,
      externalDataDegraded: busyResult.failures.length > 0 || windowResult.failures.length > 0,
    };
  }

  async getFreeIntervalsWithStatus(
    options: Omit<GetAvailableSlotsOptions, 'slotDuration'>,
  ): Promise<FreeIntervals & { externalDataDegraded: boolean }> {
    const {
      calendarId,
      organizationId,
      timezone,
      startDate,
      endDate,
      excludeAppointmentId,
      policy,
    } = options;

    const rangeStart = new Date(startDate);
    const rangeEnd = new Date(endDate);
    const externalRangeStart = this.toRangeStart(rangeStart);
    const externalRangeEnd = this.toRangeEnd(rangeEnd);

    const [appointments, busyResult, windowResult] = await Promise.all([
      this.getBookedAppointments(calendarId, rangeStart, rangeEnd, excludeAppointmentId),
      this.computationService.getExternalBusySlotsAllowingFailure(
        organizationId,
        calendarId,
        externalRangeStart,
        externalRangeEnd,
      ),
      this.computationService.getExternalAvailableWindowsAllowingFailure(
        organizationId,
        calendarId,
        externalRangeStart,
        externalRangeEnd,
      ),
    ]);

    const allBusyTimes = this.combineBookedAndExternal(appointments, busyResult.items, policy);

    const free = await this.computationService.computeFreeIntervals(
      calendarId,
      timezone,
      rangeStart,
      rangeEnd,
      allBusyTimes,
      policy,
      windowResult.items,
    );

    return {
      ...free,
      externalDataDegraded: busyResult.failures.length > 0 || windowResult.failures.length > 0,
    };
  }

  async isSlotAvailable(options: IsSlotAvailableOptions): Promise<AvailabilityCheckResult> {
    return this.checkIntervalAvailability(options, (schedules) =>
      this.isWithinSchedule(schedules, options.start, options.end, options.timezone),
    );
  }

  async isSpanAvailable(options: IsSlotAvailableOptions): Promise<AvailabilityCheckResult> {
    return this.checkIntervalAvailability(options, (schedules) =>
      this.isSpanWithinSchedule(schedules, options.start, options.end, options.timezone),
    );
  }

  isMultiDaySpan(start: Date, end: Date, timezone: string): boolean {
    return (
      this.dateToNaiveLocal(start, timezone).split('T')[0] !==
      this.dateToNaiveLocal(end, timezone).split('T')[0]
    );
  }

  async isFullDaySpan(options: IsSlotAvailableOptions): Promise<boolean> {
    const { calendarId, organizationId, timezone, start, end, policy } = options;

    if (!this.isMultiDaySpan(start, end, timezone)) {
      return false;
    }

    const appointments = await this.getBookedAppointments(calendarId, start, end);

    const [externalBusySlots, externalAvailableWindows] = await Promise.all([
      this.computationService.getExternalBusySlots(organizationId, calendarId, start, end),
      this.computationService.getExternalAvailableWindows(organizationId, calendarId, start, end),
    ]);

    const busyTimes = this.combineBookedAndExternal(appointments, externalBusySlots, policy);

    const days = await this.computationService.computeDayAvailability(
      calendarId,
      timezone,
      start,
      end,
      busyTimes,
      policy,
      externalAvailableWindows,
    );

    const scheduledDays = days.filter((day) => day.hasSchedule);

    if (scheduledDays.length === 0) {
      return false;
    }

    if (!scheduledDays.every((day) => day.available && day.windowStart && day.windowEnd)) {
      return false;
    }

    const first = scheduledDays[0];
    const last = scheduledDays[scheduledDays.length - 1];

    return (
      first.windowStart!.getTime() === start.getTime() &&
      last.windowEnd!.getTime() === end.getTime()
    );
  }

  private async checkIntervalAvailability(
    options: IsSlotAvailableOptions,
    scheduleCheck: (schedules: AvailabilitySchedule[]) => boolean,
  ): Promise<AvailabilityCheckResult> {
    const { calendarId, organizationId, timezone, start, end, excludeAppointmentId, policy } =
      options;

    const now = Date.now();
    const earliest = now + policy.minBookingNoticeMin * 60_000;
    if (start.getTime() < earliest) {
      return { available: false, reason: 'outside_booking_window' };
    }
    if (policy.maxAdvanceBookingDays !== null) {
      const horizonEnd = this.computationService.computeHorizonEnd(
        new Date(now),
        policy.maxAdvanceBookingDays,
        timezone,
      );
      if (horizonEnd && start > horizonEnd) {
        return { available: false, reason: 'outside_booking_window' };
      }
    }

    const internalResult = await this.checkInternalConflict(
      this.appointmentRepository.manager,
      calendarId,
      start,
      end,
      policy,
      excludeAppointmentId,
    );
    if (!internalResult.available) {
      return internalResult;
    }

    const overrideResult = await this.checkOverrides(calendarId, start, end, timezone);
    if (overrideResult.hasBlockingOverride) {
      return {
        available: false,
        reason: 'blocked_by_override',
        conflictingSlot: overrideResult.blockingOverride
          ? {
              start: this.naiveLocalToDate(
                overrideNaiveInterval(overrideResult.blockingOverride).startAt,
                timezone,
              ),
              end: this.naiveLocalToDate(
                overrideNaiveInterval(overrideResult.blockingOverride).endAt,
                timezone,
              ),
              source: 'override',
            }
          : undefined,
      };
    }
    let hasExternalAvailableWindow: boolean;

    try {
      hasExternalAvailableWindow = await this.hasContainingExternalAvailableWindow(
        organizationId,
        calendarId,
        start,
        end,
      );
    } catch (error) {
      return this.externalCheckFailed(error);
    }

    if (overrideResult.hasAvailableOverride || hasExternalAvailableWindow) {
      try {
        const externalConflict = await this.checkExternalConflict(
          organizationId,
          calendarId,
          start,
          end,
        );
        if (externalConflict) {
          return {
            available: false,
            reason: 'external_conflict',
            conflictingSlot: {
              start: externalConflict.start,
              end: externalConflict.end,
              source: 'external_calendar',
            },
          };
        }
      } catch (error) {
        return this.externalCheckFailed(error);
      }

      return { available: true };
    }

    const schedules = await this.scheduleRepository.find({
      where: { calendar: { id: calendarId } },
    });

    if (schedules.length === 0) {
      return {
        available: false,
        reason: 'outside_schedule',
      };
    }

    if (!scheduleCheck(schedules)) {
      return {
        available: false,
        reason: 'outside_schedule',
      };
    }

    try {
      const externalConflict = await this.checkExternalConflict(
        organizationId,
        calendarId,
        start,
        end,
      );
      if (externalConflict) {
        return {
          available: false,
          reason: 'external_conflict',
          conflictingSlot: {
            start: externalConflict.start,
            end: externalConflict.end,
            source: 'external_calendar',
          },
        };
      }
    } catch (error) {
      return this.externalCheckFailed(error);
    }

    return { available: true };
  }

  async checkInternalConflict(
    manager: EntityManager,
    calendarId: string,
    start: Date,
    end: Date,
    policy: ResolvedSchedulingPolicy,
    excludeAppointmentId?: string,
  ): Promise<AvailabilityCheckResult> {
    const window = this.computationService.conflictWindowForCandidate(start, end, policy);
    const conflict = await this.checkAppointmentConflict(
      manager,
      calendarId,
      window.start,
      window.end,
      excludeAppointmentId,
    );

    if (!conflict) {
      return { available: true };
    }

    return {
      available: false,
      reason: 'existing_appointment',
      conflictingSlot: { start: conflict.start, end: conflict.end, source: 'appointment' },
    };
  }

  private externalCheckFailed(error: unknown): AvailabilityCheckResult {
    this.logger.error(
      `External calendar check failed, refusing the booking to avoid double-booking: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );

    return { available: false, reason: 'external_check_failed' };
  }

  async getPublicAvailability(
    calendarFormId: string,
    query: PublicAvailabilityQueryDto,
  ): Promise<PublicAvailabilityResponseDto> {
    const calendarForm = await this.validateCalendarForm(calendarFormId);
    const calendar = calendarForm.calendar;

    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);
    const slotDuration = query.slotDuration ?? 30;

    this.validateDateRange(startDate, endDate);

    const policy = resolveSchedulingPolicy(calendar, calendarForm);

    const { slots: availableSlots, externalDataDegraded } = await this.getAvailableSlotsWithStatus({
      calendarId: calendar.id,
      organizationId: calendar.organization.id,
      timezone: calendar.timezone,
      startDate,
      endDate,
      slotDuration,
      policy,
    });

    const schedules = await this.computationService.getSchedules(calendar.id);

    return {
      calendar: {
        id: calendar.id,
        name: calendar.name,
        slug: calendar.slug,
      },
      startDate: query.startDate,
      endDate: query.endDate,
      slotDuration,
      weeklySchedule: schedules.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime.slice(0, 5),
        endTime: s.endTime.slice(0, 5),
      })),
      availableSlots: availableSlots.map((slot) => ({
        date: slot.date,
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
      })),
      policy,
      externalDataDegraded,
    };
  }

  async getPublicDayAvailability(
    calendarFormId: string,
    query: PublicDayAvailabilityQueryDto,
  ): Promise<PublicDayAvailabilityResponseDto> {
    const calendarForm = await this.validateCalendarForm(calendarFormId);
    const calendar = calendarForm.calendar;

    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);

    this.validateDateRange(startDate, endDate, CalendarAvailabilityService.MAX_DAY_RANGE_DAYS);

    const policy = resolveSchedulingPolicy(calendar, calendarForm);

    const appointments = await this.getBookedAppointments(calendar.id, startDate, endDate);

    const externalRangeStart = this.toRangeStart(startDate);
    const externalRangeEnd = this.toRangeEnd(endDate);

    const [busyResult, windowResult] = await Promise.all([
      this.computationService.getExternalBusySlotsAllowingFailure(
        calendar.organization.id,
        calendar.id,
        externalRangeStart,
        externalRangeEnd,
      ),
      this.computationService.getExternalAvailableWindowsAllowingFailure(
        calendar.organization.id,
        calendar.id,
        externalRangeStart,
        externalRangeEnd,
      ),
    ]);

    const externalBusySlots = busyResult.items;
    const externalAvailableWindows = windowResult.items;

    const allBusyTimes = this.combineBookedAndExternal(appointments, externalBusySlots, policy);

    const days = await this.computationService.computeDayAvailability(
      calendar.id,
      calendar.timezone,
      startDate,
      endDate,
      allBusyTimes,
      policy,
      externalAvailableWindows,
    );

    return {
      calendar: {
        id: calendar.id,
        name: calendar.name,
        slug: calendar.slug,
      },
      startDate: query.startDate,
      endDate: query.endDate,
      days: days.map((day) => ({
        date: day.date,
        hasSchedule: day.hasSchedule,
        available: day.available,
        startAllowed: day.startAllowed,
        windowStart: day.windowStart?.toISOString() ?? null,
        windowEnd: day.windowEnd?.toISOString() ?? null,
      })),
      policy,
      externalDataDegraded: busyResult.failures.length > 0 || windowResult.failures.length > 0,
    };
  }

  private async validateCalendarForm(calendarFormId: string): Promise<CalendarForm> {
    const calendarForm = await this.calendarFormRepository.findOne({
      where: { id: calendarFormId },
      relations: ['calendar', 'calendar.organization'],
    });

    if (!calendarForm) {
      throw new NotFoundException('Booking form not found');
    }

    if (!calendarForm.isActive) {
      throw new BadRequestException('This booking form is not currently available');
    }

    if (!calendarForm.calendar.isActive) {
      throw new BadRequestException('This calendar is not currently accepting bookings');
    }

    return calendarForm;
  }

  private validateDateRange(
    startDate: Date,
    endDate: Date,
    maxDays = CalendarAvailabilityService.MAX_DATE_RANGE_DAYS,
  ): void {
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new BadRequestException('Invalid date format');
    }

    if (endDate < startDate) {
      throw new BadRequestException('endDate must be greater than or equal to startDate');
    }

    const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays > maxDays) {
      throw new BadRequestException(`Date range cannot exceed ${maxDays} days`);
    }
  }

  private toRangeStart(value: Date): Date {
    const rangeStart = new Date(value);
    rangeStart.setUTCHours(0, 0, 0, 0);
    return rangeStart;
  }

  private toRangeEnd(value: Date): Date {
    const rangeEnd = new Date(value);
    rangeEnd.setUTCHours(23, 59, 59, 999);
    return rangeEnd;
  }

  private async getBookedAppointments(
    calendarId: string,
    startDate: Date,
    endDate: Date,
    excludeAppointmentId?: string,
  ): Promise<Appointment[]> {
    const rangeStart = this.toRangeStart(startDate);
    const rangeEnd = this.toRangeEnd(endDate);

    const queryBuilder = this.appointmentRepository
      .createQueryBuilder('appointment')
      .where('appointment.calendarId = :calendarId', { calendarId })
      .andWhere('appointment.status != :cancelled', {
        cancelled: AppointmentStatus.CANCELLED,
      })
      .andWhere('appointment.start < :rangeEnd', { rangeEnd })
      .andWhere('appointment.end > :rangeStart', { rangeStart })
      .select(['appointment.id', 'appointment.start', 'appointment.end']);

    if (excludeAppointmentId) {
      queryBuilder.andWhere('appointment.id != :excludeId', { excludeId: excludeAppointmentId });
    }

    return queryBuilder.getMany();
  }

  private combineBookedAndExternal(
    appointments: Appointment[],
    externalBusySlots: BusySlot[],
    policy: ResolvedSchedulingPolicy,
  ): BusySlot[] {
    const internal: BusySlot[] = appointments.map((apt) => ({ start: apt.start, end: apt.end }));
    const buffered = this.computationService.expandBusyByBuffers(internal, policy);
    return [...buffered, ...externalBusySlots.map((s) => ({ start: s.start, end: s.end }))];
  }

  private async checkAppointmentConflict(
    manager: EntityManager,
    calendarId: string,
    start: Date,
    end: Date,
    excludeId?: string,
  ): Promise<Appointment | null> {
    const queryBuilder = manager
      .getRepository(Appointment)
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

    return queryBuilder.getOne();
  }

  private async checkOverrides(
    calendarId: string,
    start: Date,
    end: Date,
    timezone: string,
  ): Promise<{
    hasBlockingOverride: boolean;
    hasAvailableOverride: boolean;
    blockingOverride?: AvailabilityOverride;
  }> {
    const localStart = this.dateToNaiveLocal(start, timezone);
    const localEnd = this.dateToNaiveLocal(end, timezone);

    const overrides = await this.overrideService.getOverridesInRange(
      calendarId,
      localStart,
      localEnd,
    );

    let hasBlockingOverride = false;
    let hasAvailableOverride = false;
    let blockingOverride: AvailabilityOverride | undefined;

    for (const override of overrides) {
      const { startAt: overrideStart, endAt: overrideEnd } = overrideNaiveInterval(override);

      if (overrideStart <= localStart && overrideEnd >= localEnd) {
        if (!override.isAvailable) {
          hasBlockingOverride = true;
          blockingOverride = override;
          break;
        } else {
          hasAvailableOverride = true;
        }
      } else if (!override.isAvailable && overrideStart < localEnd && overrideEnd > localStart) {
        hasBlockingOverride = true;
        blockingOverride = override;
        break;
      }
    }

    return { hasBlockingOverride, hasAvailableOverride, blockingOverride };
  }

  private dateToNaiveLocal(date: Date, timezone: string): string {
    const formatter = new Intl.DateTimeFormat('sv-SE', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return formatter.format(date).replace(' ', 'T');
  }

  private naiveLocalToDate(naiveLocal: string, timezone: string): Date {
    const [datePart, timePart] = naiveLocal.split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hour, minute, second] = timePart.split(':').map(Number);

    const utcDate = new Date(Date.UTC(year, month - 1, day, hour, minute, second));

    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(utcDate);
    const tzYear = Number(parts.find((p) => p.type === 'year')?.value);
    const tzMonth = Number(parts.find((p) => p.type === 'month')?.value);
    const tzDay = Number(parts.find((p) => p.type === 'day')?.value);
    const tzHour = Number(parts.find((p) => p.type === 'hour')?.value);
    const tzMinute = Number(parts.find((p) => p.type === 'minute')?.value);
    const tzSecond = Number(parts.find((p) => p.type === 'second')?.value);

    const tzAsUtc = Date.UTC(tzYear, tzMonth - 1, tzDay, tzHour, tzMinute, tzSecond);
    const offsetMs = tzAsUtc - utcDate.getTime();

    return new Date(utcDate.getTime() - offsetMs);
  }

  private isWithinSchedule(
    schedules: AvailabilitySchedule[],
    start: Date,
    end: Date,
    timezone: string,
  ): boolean {
    const dayOfWeek = this.getDayOfWeekForTimezone(start, timezone);

    const { startTime, endTime } = this.getTimeStringsInTimezone(start, end, timezone);

    for (const schedule of schedules) {
      if (schedule.dayOfWeek !== dayOfWeek) {
        continue;
      }

      const scheduleStart = this.normalizeTimeString(schedule.startTime);
      const scheduleEnd = this.normalizeTimeString(schedule.endTime);

      if (startTime >= scheduleStart && endTime <= scheduleEnd) {
        return true;
      }
    }

    return false;
  }

  private isSpanWithinSchedule(
    schedules: AvailabilitySchedule[],
    start: Date,
    end: Date,
    timezone: string,
  ): boolean {
    const startDay = this.getDayOfWeekForTimezone(start, timezone);
    const endDay = this.getDayOfWeekForTimezone(end, timezone);

    const { startTime, endTime } = this.getTimeStringsInTimezone(start, end, timezone);

    const startsInWindow = schedules.some(
      (schedule) =>
        schedule.dayOfWeek === startDay &&
        startTime >= this.normalizeTimeString(schedule.startTime) &&
        startTime < this.normalizeTimeString(schedule.endTime),
    );

    const endsInWindow = schedules.some(
      (schedule) =>
        schedule.dayOfWeek === endDay &&
        endTime > this.normalizeTimeString(schedule.startTime) &&
        endTime <= this.normalizeTimeString(schedule.endTime),
    );

    return startsInWindow && endsInWindow;
  }

  private getDayOfWeekForTimezone(date: Date, timezone: string): DayOfWeek {
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      timeZone: timezone,
    };

    const dayName = date.toLocaleDateString('en-US', options).toLowerCase();
    const dayMap: Record<string, DayOfWeek> = {
      sunday: DayOfWeek.SUNDAY,
      monday: DayOfWeek.MONDAY,
      tuesday: DayOfWeek.TUESDAY,
      wednesday: DayOfWeek.WEDNESDAY,
      thursday: DayOfWeek.THURSDAY,
      friday: DayOfWeek.FRIDAY,
      saturday: DayOfWeek.SATURDAY,
    };

    return dayMap[dayName] ?? DayOfWeek.SUNDAY;
  }

  private getTimeStringsInTimezone(
    start: Date,
    end: Date,
    timezone: string,
  ): { startTime: string; endTime: string } {
    const formatTime = (date: Date): string => {
      const formatter = new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: timezone,
      });
      const parts = formatter.formatToParts(date);
      const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
      const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
      return `${hour}:${minute}`;
    };

    return {
      startTime: formatTime(start),
      endTime: formatTime(end),
    };
  }

  private normalizeTimeString(time: string): string {
    return time.slice(0, 5);
  }

  private async hasContainingExternalAvailableWindow(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<boolean> {
    const windows = await this.computationService.getExternalAvailableWindows(
      organizationId,
      calendarId,
      start,
      end,
    );

    return windows.some((window) => window.start <= start && window.end >= end);
  }

  private async checkExternalConflict(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<BusySlot | null> {
    const externalBusySlots = await this.computationService.getExternalBusySlots(
      organizationId,
      calendarId,
      start,
      end,
    );

    for (const slot of externalBusySlots) {
      if (slot.start < end && slot.end > start) {
        return slot;
      }
    }

    return null;
  }
}
