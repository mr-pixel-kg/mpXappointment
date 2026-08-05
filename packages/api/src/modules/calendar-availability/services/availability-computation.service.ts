import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ResolvedSchedulingPolicy } from '../../calendars/utils/resolve-scheduling-policy';
import { PluginInvokerService } from '../../plugins/infrastructure/services/plugin-invoker.service';
import { AvailabilityOverride } from '../entities/availability-override.entity';
import { AvailabilitySchedule } from '../entities/availability-schedule.entity';
import { DAY_INDEX_TO_ENUM, DayOfWeek } from '../enums/day-of-week.enum';
import { naiveTimestampString } from '../utils/naive-timestamp';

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
    const rangeEndLocal = this.dateToNaiveLocal(rangeEnd, timezone);

    const relevantOverrides = overrides.filter(
      (o) =>
        naiveTimestampString(o.startAt) < rangeEndLocal &&
        naiveTimestampString(o.endAt) > rangeStartLocal,
    );

    if (schedules.length === 0 && !relevantOverrides.some((o) => o.isAvailable)) {
      return [];
    }

    const slots: AvailableSlot[] = [];
    const now = new Date();
    const earliestBookable = new Date(now.getTime() + policy.minBookingNoticeMin * 60_000);
    const horizonEnd = this.computeHorizonEnd(now, policy.maxAdvanceBookingDays, timezone);

    for (const date of this.iterateDays(rangeStart, rangeEnd)) {
      const dayOfWeek = this.getDayOfWeekForTimezone(date, timezone);

      const daySchedules = schedulesByDay.get(dayOfWeek) ?? [];

      let availableWindows: TimeWindow[] = daySchedules.map((s) =>
        this.timeToTimestamp(date, s.startTime, s.endTime, timezone),
      );

      const dayOverrides = relevantOverrides.filter((o) => this.overlapsDay(o, date, timezone));
      const dayBlockingOverrides: BusySlot[] = [];
      const dayLocalDate = this.dateToNaiveLocal(date, timezone).split('T')[0];
      const dayStart = this.naiveLocalToDate(`${dayLocalDate}T00:00:00`, timezone);
      const dayEnd = this.naiveLocalToDate(`${dayLocalDate}T23:59:59`, timezone);

      for (const override of dayOverrides) {
        const overrideStart = this.naiveLocalToDate(
          naiveTimestampString(override.startAt),
          timezone,
        );
        const overrideEnd = this.naiveLocalToDate(naiveTimestampString(override.endAt), timezone);

        const clippedStart = overrideStart < dayStart ? dayStart : overrideStart;
        const clippedEnd = overrideEnd > dayEnd ? dayEnd : overrideEnd;

        if (clippedEnd <= clippedStart) {
          continue;
        }

        if (override.isAvailable) {
          availableWindows.push({ start: clippedStart, end: clippedEnd });
        } else {
          dayBlockingOverrides.push({ start: clippedStart, end: clippedEnd });
        }
      }

      availableWindows = this.mergeWindows(availableWindows);

      for (const window of availableWindows) {
        const windowSlots = this.generateSlots(window, slotDurationMin);

        for (const slot of windowSlots) {
          if (slot.start <= now) continue;
          if (slot.start < earliestBookable) continue;
          if (horizonEnd !== null && slot.start > horizonEnd) continue;
          if (this.isBusy(slot, busySlots)) continue;
          if (this.isBusy(slot, dayBlockingOverrides)) continue;
          slots.push({
            date: this.formatDate(slot.start),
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
    const rangeEndLocal = this.dateToNaiveLocal(rangeEnd, timezone);

    const relevantOverrides = overrides.filter(
      (o) =>
        naiveTimestampString(o.startAt) < rangeEndLocal &&
        naiveTimestampString(o.endAt) > rangeStartLocal,
    );

    const days: DayAvailability[] = [];
    const now = new Date();
    const earliestBookable = new Date(now.getTime() + policy.minBookingNoticeMin * 60_000);
    const horizonEnd = this.computeHorizonEnd(now, policy.maxAdvanceBookingDays, timezone);

    for (const date of this.iterateDays(rangeStart, rangeEnd)) {
      const dayOfWeek = this.getDayOfWeekForTimezone(date, timezone);

      const daySchedules = schedulesByDay.get(dayOfWeek) ?? [];

      let availableWindows: TimeWindow[] = daySchedules.map((s) =>
        this.timeToTimestamp(date, s.startTime, s.endTime, timezone),
      );

      const dayOverrides = relevantOverrides.filter((o) => this.overlapsDay(o, date, timezone));
      const dayBlockingOverrides: BusySlot[] = [];
      const dayLocalDate = this.dateToNaiveLocal(date, timezone).split('T')[0];
      const dayStart = this.naiveLocalToDate(`${dayLocalDate}T00:00:00`, timezone);
      const dayEnd = this.naiveLocalToDate(`${dayLocalDate}T23:59:59`, timezone);

      for (const override of dayOverrides) {
        const overrideStart = this.naiveLocalToDate(
          naiveTimestampString(override.startAt),
          timezone,
        );
        const overrideEnd = this.naiveLocalToDate(naiveTimestampString(override.endAt), timezone);

        const clippedStart = overrideStart < dayStart ? dayStart : overrideStart;
        const clippedEnd = overrideEnd > dayEnd ? dayEnd : overrideEnd;

        if (clippedEnd <= clippedStart) {
          continue;
        }

        if (override.isAvailable) {
          availableWindows.push({ start: clippedStart, end: clippedEnd });
        } else {
          dayBlockingOverrides.push({ start: clippedStart, end: clippedEnd });
        }
      }

      availableWindows = this.mergeWindows(availableWindows);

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

  expandBusyByBuffers(busySlots: BusySlot[], policy: ResolvedSchedulingPolicy): BusySlot[] {
    const beforeMs = policy.bufferBeforeMin * 60_000;
    const afterMs = policy.bufferAfterMin * 60_000;
    if (beforeMs === 0 && afterMs === 0) return busySlots;
    return busySlots.map((slot) => ({
      start: new Date(slot.start.getTime() - beforeMs),
      end: new Date(slot.end.getTime() + afterMs),
    }));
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

    const utcTime = Date.UTC(tzYear, tzMonth - 1, tzDay, tzHour, tzMinute, 0);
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

  private overlapsDay(override: AvailabilityOverride, date: Date, timezone: string): boolean {
    const dateStr = this.dateToNaiveLocal(date, timezone).split('T')[0];
    const dayStartLocal = `${dateStr}T00:00:00`;
    const dayEndLocal = `${dateStr}T23:59:59`;

    return (
      naiveTimestampString(override.startAt) < dayEndLocal &&
      naiveTimestampString(override.endAt) > dayStartLocal
    );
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
    return this.pluginInvoker.getExternalBusySlots(organizationId, calendarId, start, end);
  }
}
