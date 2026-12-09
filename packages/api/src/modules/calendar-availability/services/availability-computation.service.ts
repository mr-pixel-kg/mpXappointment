import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ResolvedSchedulingPolicy } from '../../calendars/utils/resolve-scheduling-policy';
import type {
  AvailableWindow,
  ExternalAvailabilityResult,
  ExternalProviderFailure,
} from '../../plugins/infrastructure/interfaces/data-provider.interface';
import { PluginInvokerService } from '../../plugins/infrastructure/services/plugin-invoker.service';
import { AvailabilityOverride } from '../entities/availability-override.entity';
import { AvailabilitySchedule } from '../entities/availability-schedule.entity';
import { DAY_INDEX_TO_ENUM, DayOfWeek } from '../enums/day-of-week.enum';
import { overrideNaiveInterval } from '../utils/override-interval';

export interface TimeWindow {
  start: Date;
  end: Date;
}

export interface BusySlot {
  start: Date;
  end: Date;
}

export interface AvailableSlot {
  date: string;
  start: Date;
  end: Date;
}

export interface FreeIntervals {
  intervals: TimeWindow[];
  latestStart: Date | null;
}

export interface DayAvailability {
  date: string;
  hasSchedule: boolean;
  available: boolean;
  startAllowed: boolean;
  windowStart: Date | null;
  windowEnd: Date | null;
}

@Injectable()
export class AvailabilityComputationService {
  constructor(
    @InjectRepository(AvailabilitySchedule)
    private readonly scheduleRepository: Repository<AvailabilitySchedule>,
    @InjectRepository(AvailabilityOverride)
    private readonly overrideRepository: Repository<AvailabilityOverride>,
    private readonly pluginInvoker: PluginInvokerService,
  ) {}

  async computeAvailableSlots(
    calendarId: string,
    timezone: string,
    rangeStart: Date,
    rangeEnd: Date,
    slotDurationMin: number,
    busySlots: BusySlot[],
    policy: ResolvedSchedulingPolicy,
    externalAvailableWindows: TimeWindow[] = [],
  ): Promise<AvailableSlot[]> {
    const schedules = await this.scheduleRepository.find({
      where: { calendar: { id: calendarId } },
    });

    const schedulesByDay = this.groupSchedulesByDay(schedules);

    const overrides = await this.overrideRepository.find({
      where: {
        calendar: { id: calendarId },
      },
    });

    const rangeStartLocal = this.dateToNaiveLocal(rangeStart, timezone);
    const rangeEndLocal = this.dateToNaiveLocal(this.lastIteratedInstant(rangeEnd), timezone);

    const relevantOverrides = overrides.filter((o) => {
      const interval = overrideNaiveInterval(o);
      return interval.startAt < rangeEndLocal && interval.endAt > rangeStartLocal;
    });

    if (
      schedules.length === 0 &&
      !relevantOverrides.some((o) => o.isAvailable) &&
      externalAvailableWindows.length === 0
    ) {
      return [];
    }

    const slots: AvailableSlot[] = [];
    const now = new Date();
    const earliestBookable = new Date(now.getTime() + policy.minBookingNoticeMin * 60_000);
    const horizonEnd = this.computeHorizonEnd(now, policy.maxAdvanceBookingDays, timezone);

    for (const date of this.iterateDays(rangeStart, rangeEnd)) {
      const { availableWindows, dayBlockingOverrides } = this.buildDayWindows(
        date,
        timezone,
        schedulesByDay,
        relevantOverrides,
        externalAvailableWindows,
      );

      for (const window of availableWindows) {
        const windowSlots = this.generateSlots(window, slotDurationMin);

        for (const slot of windowSlots) {
          if (slot.start <= now) continue;
          if (slot.start < earliestBookable) continue;
          if (horizonEnd !== null && slot.start > horizonEnd) continue;
          if (this.isBusy(slot, busySlots)) continue;
          if (this.isBusy(slot, dayBlockingOverrides)) continue;
          slots.push({
            date: this.formatDate(date),
            start: slot.start,
            end: slot.end,
          });
        }
      }
    }

    return this.deduplicateSlots(slots);
  }

  async computeDayAvailability(
    calendarId: string,
    timezone: string,
    rangeStart: Date,
    rangeEnd: Date,
    busySlots: BusySlot[],
    policy: ResolvedSchedulingPolicy,
    externalAvailableWindows: TimeWindow[] = [],
  ): Promise<DayAvailability[]> {
    const schedules = await this.scheduleRepository.find({
      where: { calendar: { id: calendarId } },
    });

    const schedulesByDay = this.groupSchedulesByDay(schedules);

    const overrides = await this.overrideRepository.find({
      where: {
        calendar: { id: calendarId },
      },
    });

    const rangeStartLocal = this.dateToNaiveLocal(rangeStart, timezone);
    const rangeEndLocal = this.dateToNaiveLocal(this.lastIteratedInstant(rangeEnd), timezone);

    const relevantOverrides = overrides.filter((o) => {
      const interval = overrideNaiveInterval(o);
      return interval.startAt < rangeEndLocal && interval.endAt > rangeStartLocal;
    });

    const days: DayAvailability[] = [];
    const now = new Date();
    const earliestBookable = new Date(now.getTime() + policy.minBookingNoticeMin * 60_000);
    const horizonEnd = this.computeHorizonEnd(now, policy.maxAdvanceBookingDays, timezone);

    for (const date of this.iterateDays(rangeStart, rangeEnd)) {
      const { availableWindows, dayBlockingOverrides } = this.buildDayWindows(
        date,
        timezone,
        schedulesByDay,
        relevantOverrides,
        externalAvailableWindows,
      );

      const dateStr = this.formatDate(date);

      if (availableWindows.length === 0) {
        days.push({
          date: dateStr,
          hasSchedule: false,
          available: false,
          startAllowed: false,
          windowStart: null,
          windowEnd: null,
        });
        continue;
      }

      const windowStart = availableWindows[0].start;
      const windowEnd = availableWindows[availableWindows.length - 1].end;

      const available = availableWindows.every(
        (window) => !this.isBusy(window, busySlots) && !this.isBusy(window, dayBlockingOverrides),
      );

      const startAllowed =
        windowStart > now &&
        windowStart >= earliestBookable &&
        (horizonEnd === null || windowStart <= horizonEnd);

      days.push({
        date: dateStr,
        hasSchedule: true,
        available,
        startAllowed,
        windowStart,
        windowEnd,
      });
    }

    return days;
  }

  async computeFreeIntervals(
    calendarId: string,
    timezone: string,
    rangeStart: Date,
    rangeEnd: Date,
    busySlots: BusySlot[],
    policy: ResolvedSchedulingPolicy,
    externalAvailableWindows: TimeWindow[] = [],
  ): Promise<FreeIntervals> {
    const [schedules, overrides] = await Promise.all([
      this.scheduleRepository.find({ where: { calendar: { id: calendarId } } }),
      this.overrideRepository.find({ where: { calendar: { id: calendarId } } }),
    ]);

    const schedulesByDay = this.groupSchedulesByDay(schedules);
    const rangeStartLocal = this.dateToNaiveLocal(rangeStart, timezone);
    const rangeEndLocal = this.dateToNaiveLocal(this.lastIteratedInstant(rangeEnd), timezone);
    const relevantOverrides = overrides.filter((o) => {
      const interval = overrideNaiveInterval(o);
      return interval.startAt < rangeEndLocal && interval.endAt > rangeStartLocal;
    });

    const now = new Date();
    const earliestStart = now.getTime() + Math.max(policy.minBookingNoticeMin, 0) * 60_000;
    const latestStart = this.computeHorizonEnd(now, policy.maxAdvanceBookingDays, timezone);

    const windows: TimeWindow[] = [];
    const blocked: BusySlot[] = [...busySlots];

    for (const date of this.iterateDays(rangeStart, rangeEnd)) {
      const { availableWindows, dayBlockingOverrides } = this.buildDayWindows(
        date,
        timezone,
        schedulesByDay,
        relevantOverrides,
        externalAvailableWindows,
      );
      windows.push(...availableWindows);
      blocked.push(...dayBlockingOverrides);
    }

    const intervals = this.subtractIntervals(this.mergeWindows(windows), blocked)
      .map((interval) =>
        interval.start.getTime() < earliestStart
          ? { start: new Date(earliestStart), end: interval.end }
          : interval,
      )
      .filter(
        (interval) =>
          interval.end > interval.start && (latestStart === null || interval.start <= latestStart),
      );

    return { intervals, latestStart };
  }

  expandBusyByBuffers(busySlots: BusySlot[], policy: ResolvedSchedulingPolicy): BusySlot[] {
    const beforeMs = policy.bufferBeforeMin * 60_000;
    const afterMs = policy.bufferAfterMin * 60_000;
    if (beforeMs === 0 && afterMs === 0) return busySlots;
    return busySlots.map((slot) => ({
      start: new Date(slot.start.getTime() - beforeMs),
      end: new Date(slot.end.getTime() + afterMs),
    }));
  }

  conflictWindowForCandidate(start: Date, end: Date, policy: ResolvedSchedulingPolicy): TimeWindow {
    return {
      start: new Date(start.getTime() - policy.bufferAfterMin * 60_000),
      end: new Date(end.getTime() + policy.bufferBeforeMin * 60_000),
    };
  }

  computeHorizonEnd(
    now: Date,
    maxAdvanceBookingDays: number | null,
    timezone: string,
  ): Date | null {
    if (maxAdvanceBookingDays === null) return null;

    const todayLocal = this.dateToNaiveLocal(now, timezone).split('T')[0];
    const [year, month, day] = todayLocal.split('-').map(Number);

    const horizonDate = new Date(Date.UTC(year, month - 1, day + maxAdvanceBookingDays, 0, 0, 0));
    const horizonLocal = `${horizonDate.toISOString().split('T')[0]}T23:59:59`;
    return this.parseTimeInTimezone(horizonLocal, timezone);
  }

  async getSchedules(calendarId: string): Promise<AvailabilitySchedule[]> {
    return this.scheduleRepository.find({
      where: { calendar: { id: calendarId } },
      order: { dayOfWeek: 'ASC', startTime: 'ASC' },
    });
  }

  private buildDayWindows(
    date: Date,
    timezone: string,
    schedulesByDay: Map<DayOfWeek, AvailabilitySchedule[]>,
    relevantOverrides: AvailabilityOverride[],
    externalAvailableWindows: TimeWindow[],
  ): { availableWindows: TimeWindow[]; dayBlockingOverrides: BusySlot[] } {
    const dayOfWeek = this.getDayOfWeekForTimezone(date);
    const daySchedules = schedulesByDay.get(dayOfWeek) ?? [];

    const availableWindows: TimeWindow[] = daySchedules.map((s) =>
      this.timeToTimestamp(date, s.startTime, s.endTime, timezone),
    );

    const dayBlockingOverrides: BusySlot[] = [];
    const dayLocalDate = date.toISOString().split('T')[0];
    const dayStart = this.naiveLocalToDate(`${dayLocalDate}T00:00:00`, timezone);
    const dayEnd = this.naiveLocalToDate(`${dayLocalDate}T23:59:59`, timezone);

    const dayOverrides = relevantOverrides.filter((o) => this.overlapsDay(o, date));

    for (const override of dayOverrides) {
      const overrideInterval = overrideNaiveInterval(override);
      const overrideStart = this.naiveLocalToDate(overrideInterval.startAt, timezone);
      const overrideEnd = this.naiveLocalToDate(overrideInterval.endAt, timezone);

      const clipped = this.clipToDay(overrideStart, overrideEnd, dayStart, dayEnd);
      if (!clipped) {
        continue;
      }

      if (override.isAvailable) {
        availableWindows.push(clipped);
      } else {
        dayBlockingOverrides.push(clipped);
      }
    }

    for (const window of externalAvailableWindows) {
      const clipped = this.clipToDay(window.start, window.end, dayStart, dayEnd);
      if (clipped) {
        availableWindows.push(clipped);
      }
    }

    return { availableWindows: this.mergeWindows(availableWindows), dayBlockingOverrides };
  }

  private clipToDay(start: Date, end: Date, dayStart: Date, dayEnd: Date): TimeWindow | null {
    const clippedStart = start < dayStart ? dayStart : start;
    const clippedEnd = end > dayEnd ? dayEnd : end;

    if (clippedEnd <= clippedStart) {
      return null;
    }

    return { start: clippedStart, end: clippedEnd };
  }

  private groupSchedulesByDay(
    schedules: AvailabilitySchedule[],
  ): Map<DayOfWeek, AvailabilitySchedule[]> {
    const map = new Map<DayOfWeek, AvailabilitySchedule[]>();

    for (const schedule of schedules) {
      const existing = map.get(schedule.dayOfWeek) || [];
      existing.push(schedule);
      map.set(schedule.dayOfWeek, existing);
    }

    return map;
  }

  private lastIteratedInstant(end: Date): Date {
    const last = new Date(end);
    last.setUTCHours(23, 59, 59, 999);
    return last;
  }

  private *iterateDays(start: Date, end: Date): Generator<Date> {
    const current = new Date(start);
    current.setUTCHours(0, 0, 0, 0);

    const endDate = new Date(end);
    endDate.setUTCHours(23, 59, 59, 999);

    while (current <= endDate) {
      yield new Date(current);
      current.setUTCDate(current.getUTCDate() + 1);
    }
  }

  private getDayOfWeekForTimezone(date: Date): DayOfWeek {
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      timeZone: 'UTC',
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

    return dayMap[dayName] ?? DAY_INDEX_TO_ENUM[date.getUTCDay()];
  }

  private timeToTimestamp(
    date: Date,
    startTime: string,
    endTime: string,
    timezone: string,
  ): TimeWindow {
    const dateStr = date.toISOString().split('T')[0];

    const startStr = `${dateStr}T${startTime}:00`;
    const endStr = `${dateStr}T${endTime}:00`;

    const start = this.parseTimeInTimezone(startStr, timezone);
    const end = this.parseTimeInTimezone(endStr, timezone);

    return { start, end };
  }

  private parseTimeInTimezone(dateTimeStr: string, timezone: string): Date {
    const parts = dateTimeStr.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/);
    if (!parts) {
      throw new Error(`Invalid datetime string: ${dateTimeStr}`);
    }

    const [, year, month, day, hours, minutes, seconds] = parts;

    const tempDate = new Date(
      Date.UTC(
        parseInt(year),
        parseInt(month) - 1,
        parseInt(day),
        parseInt(hours),
        parseInt(minutes),
        parseInt(seconds),
      ),
    );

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

    const formattedParts = formatter.formatToParts(tempDate);
    const getValue = (type: string) => formattedParts.find((p) => p.type === type)?.value ?? '0';

    const tzYear = parseInt(getValue('year'));
    const tzMonth = parseInt(getValue('month'));
    const tzDay = parseInt(getValue('day'));
    const tzHour = parseInt(getValue('hour'));
    const tzMinute = parseInt(getValue('minute'));
    const tzSecond = parseInt(getValue('second'));

    const utcTime = Date.UTC(tzYear, tzMonth - 1, tzDay, tzHour, tzMinute, tzSecond);
    const offsetMs = utcTime - tempDate.getTime();

    return new Date(
      Date.UTC(
        parseInt(year),
        parseInt(month) - 1,
        parseInt(day),
        parseInt(hours),
        parseInt(minutes),
        parseInt(seconds),
      ) - offsetMs,
    );
  }

  private overlapsDay(override: AvailabilityOverride, date: Date): boolean {
    const dateStr = date.toISOString().split('T')[0];
    const dayStartLocal = `${dateStr}T00:00:00`;
    const dayEndLocal = `${dateStr}T23:59:59`;

    const interval = overrideNaiveInterval(override);
    return interval.startAt < dayEndLocal && interval.endAt > dayStartLocal;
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
    return this.parseTimeInTimezone(naiveLocal, timezone);
  }

  private mergeWindows(windows: TimeWindow[]): TimeWindow[] {
    if (windows.length === 0) return [];

    const sorted = [...windows].sort((a, b) => a.start.getTime() - b.start.getTime());

    const merged: TimeWindow[] = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const current = sorted[i];
      const last = merged[merged.length - 1];

      if (current.start <= last.end) {
        last.end = new Date(Math.max(last.end.getTime(), current.end.getTime()));
      } else {
        merged.push(current);
      }
    }

    return merged;
  }

  private subtractIntervals(windows: TimeWindow[], busySlots: BusySlot[]): TimeWindow[] {
    const blocked = this.mergeWindows(
      busySlots
        .filter((slot) => slot.end > slot.start)
        .map((slot) => ({ start: slot.start, end: slot.end })),
    );
    const result: TimeWindow[] = [];
    let first = 0;

    for (const window of windows) {
      let cursor = window.start.getTime();
      const windowEnd = window.end.getTime();

      while (first < blocked.length && blocked[first].end.getTime() <= cursor) first++;

      for (let i = first; i < blocked.length && blocked[i].start.getTime() < windowEnd; i++) {
        const blockStart = blocked[i].start.getTime();
        if (blockStart > cursor) {
          result.push({ start: new Date(cursor), end: new Date(blockStart) });
        }
        cursor = Math.max(cursor, blocked[i].end.getTime());
      }

      if (cursor < windowEnd) {
        result.push({ start: new Date(cursor), end: new Date(windowEnd) });
      }
    }

    return result;
  }

  private generateSlots(window: TimeWindow, durationMin: number): TimeWindow[] {
    const slots: TimeWindow[] = [];
    const durationMs = durationMin * 60 * 1000;

    let slotStart = new Date(window.start);

    while (slotStart.getTime() + durationMs <= window.end.getTime()) {
      const slotEnd = new Date(slotStart.getTime() + durationMs);
      slots.push({ start: new Date(slotStart), end: slotEnd });
      slotStart = slotEnd;
    }

    return slots;
  }

  private isBusy(slot: TimeWindow, busySlots: BusySlot[]): boolean {
    return busySlots.some((busy) => busy.start < slot.end && busy.end > slot.start);
  }

  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private deduplicateSlots(slots: AvailableSlot[]): AvailableSlot[] {
    const seen = new Set<string>();
    return slots.filter((slot) => {
      const key = slot.start.toISOString();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async getExternalBusySlots(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<BusySlot[]> {
    const result = await this.pluginInvoker.getExternalBusySlots(
      organizationId,
      calendarId,
      start,
      end,
    );

    this.throwOnProviderFailure(result.failures);

    return result.items;
  }

  async getExternalAvailableWindows(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<TimeWindow[]> {
    const result = await this.pluginInvoker.getExternalAvailableWindows(
      organizationId,
      calendarId,
      start,
      end,
    );

    this.throwOnProviderFailure(result.failures);

    return result.items;
  }

  async getExternalBusySlotsAllowingFailure(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<ExternalAvailabilityResult<BusySlot>> {
    return this.pluginInvoker.getExternalBusySlots(organizationId, calendarId, start, end);
  }

  async getExternalAvailableWindowsAllowingFailure(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<ExternalAvailabilityResult<AvailableWindow>> {
    return this.pluginInvoker.getExternalAvailableWindows(organizationId, calendarId, start, end);
  }

  private throwOnProviderFailure(failures: ExternalProviderFailure[]): void {
    if (failures.length === 0) return;

    const summary = failures.map((failure) => `${failure.pluginId}: ${failure.error.message}`);

    throw new Error(`External calendar provider(s) failed: ${summary.join('; ')}`);
  }
}
