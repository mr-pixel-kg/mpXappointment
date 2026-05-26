import { CalendarVisibility } from '../../common/enums/calendar-visibility.enum';
import type { Calendar } from '../../modules/calendars/entities/calendar.entity';
import { createMockOrganization } from './organization.factory';

let calendarIdCounter = 0;

export const resetCalendarFactory = () => {
  calendarIdCounter = 0;
};

export const createMockCalendar = (overrides: Partial<Calendar> = {}): Calendar => {
  const id = overrides.id ?? `calendar-${++calendarIdCounter}`;
  const now = new Date();

  return {
    id,
    name: overrides.name ?? `Test Calendar ${calendarIdCounter}`,
    slug: overrides.slug ?? `test-calendar-${calendarIdCounter}`,
    description: 'description' in overrides ? overrides.description : null,
    color: 'color' in overrides ? overrides.color : null,
    visibility: overrides.visibility ?? CalendarVisibility.PRIVATE,
    timezone: overrides.timezone ?? 'UTC',
    isActive: overrides.isActive ?? true,
    organization: overrides.organization ?? createMockOrganization(),
    members: overrides.members ?? [],
    availabilitySchedules: overrides.availabilitySchedules ?? [],
    availabilityOverrides: overrides.availabilityOverrides ?? [],
    avatar: 'avatar' in overrides ? overrides.avatar : null,
    calendarForms: overrides.calendarForms ?? [],
    appointments: overrides.appointments ?? [],
    pluginConfigs: overrides.pluginConfigs ?? [],
    bufferBeforeMin: overrides.bufferBeforeMin ?? 0,
    bufferAfterMin: overrides.bufferAfterMin ?? 0,
    minBookingNoticeMin: overrides.minBookingNoticeMin ?? 0,
    maxAdvanceBookingDays:
      'maxAdvanceBookingDays' in overrides ? overrides.maxAdvanceBookingDays : null,
    allowCancellation: overrides.allowCancellation ?? true,
    cancellationCutoffMin:
      'cancellationCutoffMin' in overrides ? overrides.cancellationCutoffMin : null,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  } as Calendar;
};
