import type { AvailabilityOverride } from '../../modules/calendar-availability/entities/availability-override.entity';
import { AvailabilityOverrideTimeKind } from '../../modules/calendar-availability/enums/availability-override-time-kind.enum';
import { createMockCalendar } from './calendar.factory';

let overrideIdCounter = 0;

export const resetAvailabilityOverrideFactory = () => {
  overrideIdCounter = 0;
};

export const createMockOverride = (
  overrides: Partial<AvailabilityOverride> = {},
): AvailabilityOverride => {
  const id = overrides.id ?? `override-${++overrideIdCounter}`;
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const isAllDay =
    overrides.timeKind === AvailabilityOverrideTimeKind.ALL_DAY ||
    Boolean(overrides.startDate ?? overrides.endDate);

  return {
    id,
    calendar: overrides.calendar ?? createMockCalendar(),
    timeKind: isAllDay ? AvailabilityOverrideTimeKind.ALL_DAY : AvailabilityOverrideTimeKind.TIMED,
    startAt: isAllDay
      ? null
      : (overrides.startAt ?? tomorrow.toISOString().replace('T', ' ').substring(0, 19)),
    endAt: isAllDay
      ? null
      : (overrides.endAt ??
        new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000)
          .toISOString()
          .replace('T', ' ')
          .substring(0, 19)),
    startDate: isAllDay ? (overrides.startDate ?? tomorrow.toISOString().substring(0, 10)) : null,
    endDate: isAllDay
      ? (overrides.endDate ??
        new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000).toISOString().substring(0, 10))
      : null,
    isAvailable: overrides.isAvailable ?? false,
    title: 'title' in overrides ? overrides.title : null,
    createdAt: overrides.createdAt ?? now,
  } as AvailabilityOverride;
};
