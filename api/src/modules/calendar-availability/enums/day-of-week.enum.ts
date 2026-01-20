export enum DayOfWeek {
  SUNDAY = 'sunday',
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
}

export const DAY_INDEX_TO_ENUM: readonly DayOfWeek[] = [
  DayOfWeek.SUNDAY,
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
  DayOfWeek.SATURDAY,
] as const;

export function getDayOfWeek(date: Date): DayOfWeek {
  return DAY_INDEX_TO_ENUM[date.getUTCDay()];
}

export function getDayOfWeekLocal(date: Date): DayOfWeek {
  return DAY_INDEX_TO_ENUM[date.getDay()];
}

export function getNextDayOfWeek(day: DayOfWeek): DayOfWeek {
  const index = DAY_INDEX_TO_ENUM.indexOf(day);
  return DAY_INDEX_TO_ENUM[(index + 1) % 7];
}
