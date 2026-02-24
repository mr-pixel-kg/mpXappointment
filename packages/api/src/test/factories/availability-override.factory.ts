import type { AvailabilityOverride } from '../../modules/calendar-availability/entities/availability-override.entity';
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

  return {
    id,
    calendar: overrides.calendar ?? createMockCalendar(),
    startAt: overrides.startAt ?? tomorrow.toISOString().replace('T', ' ').substring(0, 19),
    endAt:
      overrides.endAt ??
      new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000)
        .toISOString()
        .replace('T', ' ')
        .substring(0, 19),
    isAvailable: overrides.isAvailable ?? false,
    title: 'title' in overrides ? overrides.title : null,
    createdAt: overrides.createdAt ?? now,
  } as AvailabilityOverride;
};
