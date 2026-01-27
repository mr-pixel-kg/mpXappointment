import { DayOfWeek } from '../../modules/calendar-availability/enums/day-of-week.enum';
import type { AvailabilitySchedule } from '../../modules/calendar-availability/entities/availability-schedule.entity';
import { createMockCalendar } from './calendar.factory';

let scheduleIdCounter = 0;

export const resetAvailabilityScheduleFactory = () => {
  scheduleIdCounter = 0;
};

export const createMockSchedule = (
  overrides: Partial<AvailabilitySchedule> = {},
): AvailabilitySchedule => {
  const id = overrides.id ?? `schedule-${++scheduleIdCounter}`;
  const now = new Date();

  return {
    id,
    calendar: overrides.calendar ?? createMockCalendar(),
    dayOfWeek: overrides.dayOfWeek ?? DayOfWeek.MONDAY,
    startTime: overrides.startTime ?? '09:00:00',
    endTime: overrides.endTime ?? '17:00:00',
    createdAt: overrides.createdAt ?? now,
  } as AvailabilitySchedule;
};
