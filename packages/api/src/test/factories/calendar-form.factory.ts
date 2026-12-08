import type { CalendarForm } from '../../modules/calendars/entities/calendar-form.entity';
import { createMockCalendar } from './calendar.factory';
import { createMockForm } from './form.factory';

let calendarFormIdCounter = 0;

export const resetCalendarFormFactory = () => {
  calendarFormIdCounter = 0;
};

export const createMockCalendarForm = (overrides: Partial<CalendarForm> = {}): CalendarForm => {
  const id = overrides.id ?? `calendar-form-${++calendarFormIdCounter}`;
  const now = new Date();

  return {
    id,
    calendar: overrides.calendar ?? createMockCalendar(),
    form: overrides.form ?? createMockForm(),
    slug: overrides.slug ?? `booking-${calendarFormIdCounter}`,
    isActive: overrides.isActive ?? true,
    confirmationRequired: overrides.confirmationRequired ?? false,
    isPromoted: overrides.isPromoted ?? false,
    bufferBeforeMin: 'bufferBeforeMin' in overrides ? overrides.bufferBeforeMin : null,
    bufferAfterMin: 'bufferAfterMin' in overrides ? overrides.bufferAfterMin : null,
    minBookingNoticeMin: 'minBookingNoticeMin' in overrides ? overrides.minBookingNoticeMin : null,
    maxAdvanceBookingDays:
      'maxAdvanceBookingDays' in overrides ? overrides.maxAdvanceBookingDays : null,
    allowCancellation: 'allowCancellation' in overrides ? overrides.allowCancellation : null,
    cancellationCutoffMin:
      'cancellationCutoffMin' in overrides ? overrides.cancellationCutoffMin : null,
    submissions: overrides.submissions ?? [],
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  } as CalendarForm;
};
