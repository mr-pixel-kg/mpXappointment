import { addDays } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';

import { AvailabilityOverride } from '../entities/availability-override.entity';
import { AvailabilityOverrideTimeKind } from '../enums/availability-override-time-kind.enum';
import { naiveTimestampString } from './naive-timestamp';

export interface NaiveOverrideInterval {
  startAt: string;
  endAt: string;
}

export function overrideNaiveInterval(
  override: Pick<AvailabilityOverride, 'timeKind' | 'startAt' | 'endAt' | 'startDate' | 'endDate'>,
): NaiveOverrideInterval {
  if (override.timeKind === AvailabilityOverrideTimeKind.ALL_DAY) {
    return {
      startAt: `${dateOnly(override.startDate as string)}T00:00:00`,
      endAt: `${dateOnly(override.endDate as string)}T00:00:00`,
    };
  }

  return {
    startAt: naiveTimestampString(override.startAt as string),
    endAt: naiveTimestampString(override.endAt as string),
  };
}

function shiftCalendarDate(date: string, days: number): string {
  return formatInTimeZone(addDays(new Date(`${date}T00:00:00Z`), days), 'UTC', 'yyyy-MM-dd');
}

export function allDayExclusiveEndDate(inclusiveLastDate: string): string {
  return shiftCalendarDate(inclusiveLastDate, 1);
}

export function allDayInclusiveLastDate(exclusiveEndDate: string): string {
  return shiftCalendarDate(exclusiveEndDate, -1);
}

export function dateOnly(value: string | Date): string {
  if (value instanceof Date) return formatInTimeZone(value, 'UTC', 'yyyy-MM-dd');
  return value.slice(0, 10);
}
