import { CalendarDate, parseDate, getLocalTimeZone, today } from '@internationalized/date';

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export function toCalendarDate(dateStr: string): CalendarDate {
  return parseDate(dateStr);
}

export function fromCalendarDate(value: DateParts): string {
  const year = value.year.toString().padStart(4, '0');
  const month = value.month.toString().padStart(2, '0');
  const day = value.day.toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayCalendarDate(): CalendarDate {
  const value = today(getLocalTimeZone());
  return new CalendarDate(value.year, value.month, value.day);
}
