import type { AvailabilityOverride, CreateOverrideDto } from '@/types';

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
    if (override.endAt < nowLocal) {
      past.push(override);
    } else {
      upcoming.push(override);
    }
  }

  upcoming.sort((a, b) => a.startAt.localeCompare(b.startAt));
  past.sort((a, b) => b.startAt.localeCompare(a.startAt));

  return { upcoming, past };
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
  const startTime = config.allDay ? '00:00' : config.startTime;
  const endTime = config.allDay ? '23:59' : config.endTime;

  return [...dates]
    .sort((a, b) => a.localeCompare(b))
    .map((date) => ({
      startAt: buildDateTimeString(date, startTime),
      endAt: buildDateTimeString(date, endTime),
      isAvailable: config.isAvailable,
      ...(config.title ? { title: config.title } : {}),
    }));
}

export function dateRangeToOverrideDto(
  startDate: string,
  endDate: string,
  config: OverrideTimeConfig,
): CreateOverrideDto {
  const startTime = config.allDay ? '00:00' : config.startTime;
  const endTime = config.allDay ? '23:59' : config.endTime;

  return {
    startAt: buildDateTimeString(startDate, startTime),
    endAt: buildDateTimeString(endDate, endTime),
    isAvailable: config.isAvailable,
    ...(config.title ? { title: config.title } : {}),
  };
}
