import {
  AvailabilityOverrideTimeKind,
  type AvailabilityOverride,
  type CreateOverrideDto,
} from '@/types';

function shiftDate(date: string, days: number): string {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().substring(0, 10);
}

export function toExclusiveEndDate(inclusiveLastDate: string): string {
  return shiftDate(inclusiveLastDate, 1);
}

export function toInclusiveLastDate(exclusiveEndDate: string): string {
  return shiftDate(exclusiveEndDate, -1);
}

export function isAllDayOverride(override: AvailabilityOverride): boolean {
  return override.timeKind === AvailabilityOverrideTimeKind.ALL_DAY;
}

export function overrideSortKey(override: AvailabilityOverride): string {
  if (override.startDate) return `${override.startDate}T00:00:00`;
  return override.startAt ?? '';
}

export function overrideEndKey(override: AvailabilityOverride): string {
  if (override.endDate) return `${override.endDate}T00:00:00`;
  return override.endAt ?? '';
}

export interface ParsedDateTime {
  date: string;
  time: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

export function parseLocalDateTime(localDateTime: string): ParsedDateTime {
  const [datePart = '', timePart = ''] = localDateTime.split('T');
  const [yearStr = '0', monthStr = '0', dayStr = '0'] = datePart.split('-');
  const [hourStr = '0', minuteStr = '0'] = timePart.split(':');

  return {
    date: datePart,
    time: timePart.slice(0, 5),
    year: Number(yearStr),
    month: Number(monthStr),
    day: Number(dayStr),
    hour: Number(hourStr),
    minute: Number(minuteStr),
  };
}

export function buildDateTimeString(date: string, time: string): string {
  return `${date}T${time}:00`;
}

export function formatDateTime(localDateTime: string): string {
  const parsed = parseLocalDateTime(localDateTime);
  const date = new Date(parsed.year, parsed.month - 1, parsed.day, parsed.hour, parsed.minute);

  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatDateRange(startAt: string, endAt: string): string {
  const startParsed = parseLocalDateTime(startAt);
  const endParsed = parseLocalDateTime(endAt);
  const sameDay = startParsed.date === endParsed.date;

  if (sameDay) {
    const startDate = new Date(
      startParsed.year,
      startParsed.month - 1,
      startParsed.day,
      startParsed.hour,
      startParsed.minute,
    );
    const endDate = new Date(
      endParsed.year,
      endParsed.month - 1,
      endParsed.day,
      endParsed.hour,
      endParsed.minute,
    );

    const dateStr = startDate.toLocaleDateString(undefined, { dateStyle: 'medium' });
    const startTimeStr = startDate.toLocaleTimeString(undefined, { timeStyle: 'short' });
    const endTimeStr = endDate.toLocaleTimeString(undefined, { timeStyle: 'short' });

    return `${dateStr} ${startTimeStr} - ${endTimeStr}`;
  }

  return `${formatDateTime(startAt)} - ${formatDateTime(endAt)}`;
}

export interface SplitOverrides {
  upcoming: AvailabilityOverride[];
  past: AvailabilityOverride[];
}

export function splitOverridesByTime(
  overrides: AvailabilityOverride[],
  nowLocal: string,
): SplitOverrides {
  const upcoming: AvailabilityOverride[] = [];
  const past: AvailabilityOverride[] = [];

  for (const override of overrides) {
    if (overrideEndKey(override) < nowLocal) {
      past.push(override);
    } else {
      upcoming.push(override);
    }
  }

  upcoming.sort((a, b) => overrideSortKey(a).localeCompare(overrideSortKey(b)));
  past.sort((a, b) => overrideSortKey(b).localeCompare(overrideSortKey(a)));

  return { upcoming, past };
}

export function formatAllDayRange(startDate: string, endDate: string, allDayLabel: string): string {
  const lastDate = toInclusiveLastDate(endDate);
  const first = new Date(`${startDate}T00:00:00Z`);
  const last = new Date(`${lastDate}T00:00:00Z`);

  const options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeZone: 'UTC' };

  if (startDate === lastDate) {
    return `${first.toLocaleDateString(undefined, options)} (${allDayLabel})`;
  }

  return `${first.toLocaleDateString(undefined, options)} – ${last.toLocaleDateString(undefined, options)} (${allDayLabel})`;
}

export function formatOverrideRange(override: AvailabilityOverride, allDayLabel: string): string {
  if (override.startDate && override.endDate) {
    return formatAllDayRange(override.startDate, override.endDate, allDayLabel);
  }

  if (!override.startAt || !override.endAt) return '';

  return formatDateRange(override.startAt, override.endAt);
}

export interface OverrideTimeConfig {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  title?: string;
  allDay: boolean;
}

export function datesToOverrideDtos(
  dates: string[],
  config: OverrideTimeConfig,
): CreateOverrideDto[] {
  return [...dates]
    .sort((a, b) => a.localeCompare(b))
    .map((date) => dateRangeToOverrideDto(date, date, config));
}

export function dateRangeToOverrideDto(
  startDate: string,
  endDate: string,
  config: OverrideTimeConfig,
): CreateOverrideDto {
  const base = {
    isAvailable: config.isAvailable,
    ...(config.title ? { title: config.title } : {}),
  };

  if (config.allDay) {
    return {
      ...base,
      startDate,
      endDate: toExclusiveEndDate(endDate),
    };
  }

  return {
    ...base,
    startAt: buildDateTimeString(startDate, config.startTime),
    endAt: buildDateTimeString(endDate, config.endTime),
  };
}
