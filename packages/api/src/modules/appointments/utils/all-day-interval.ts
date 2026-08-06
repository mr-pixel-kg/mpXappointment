import { addDays } from 'date-fns';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

import { AppointmentTimeKind } from '../enums/appointment-time-kind.enum';

export interface AllDayInterval {
  startDate: string;
  endDate: string;
}

export function resolveAppointmentAllDay(appointment: {
  timeKind: AppointmentTimeKind;
  startDate: string | null;
  endDate: string | null;
}): AllDayInterval | undefined {
  if (appointment.timeKind !== AppointmentTimeKind.ALL_DAY) return undefined;
  if (!appointment.startDate || !appointment.endDate) return undefined;

  return {
    startDate: appointment.startDate,
    endDate: appointment.endDate,
  };
}

export function toCalendarDate(instant: Date, timezone: string): string {
  return formatInTimeZone(instant, timezone, 'yyyy-MM-dd');
}

function shiftCalendarDate(date: string, days: number): string {
  return formatInTimeZone(addDays(new Date(`${date}T00:00:00Z`), days), 'UTC', 'yyyy-MM-dd');
}

export function allDayIntervalFromInstants(
  start: Date,
  end: Date,
  timezone: string,
): AllDayInterval {
  const startDate = toCalendarDate(start, timezone);
  const lastDate = resolveLastCalendarDate(start, end, timezone);

  return {
    startDate,
    endDate: shiftCalendarDate(lastDate, 1),
  };
}

export function allDayInstants(
  interval: AllDayInterval,
  timezone: string,
): { start: Date; end: Date } {
  return {
    start: fromZonedTime(`${interval.startDate}T00:00:00`, timezone),
    end: fromZonedTime(`${interval.endDate}T00:00:00`, timezone),
  };
}

export function allDayInclusiveLastDate(interval: AllDayInterval): string {
  return shiftCalendarDate(interval.endDate, -1);
}

export function allDayDayCount(interval: AllDayInterval): number {
  const start = new Date(`${interval.startDate}T00:00:00Z`).getTime();
  const end = new Date(`${interval.endDate}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86_400_000);
}

function resolveLastCalendarDate(start: Date, end: Date, timezone: string): string {
  const startDate = toCalendarDate(start, timezone);
  const endDate = toCalendarDate(end, timezone);

  if (endDate === startDate) return startDate;

  const endsAtMidnight = formatInTimeZone(end, timezone, 'HH:mm:ss') === '00:00:00';
  return endsAtMidnight ? shiftCalendarDate(endDate, -1) : endDate;
}
