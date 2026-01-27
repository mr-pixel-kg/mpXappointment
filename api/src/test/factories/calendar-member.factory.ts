import { CalendarRole } from '../../common/enums/calendar-role.enum';
import type { CalendarMember } from '../../modules/calendars/entities/calendar-member.entity';
import { createMockCalendar } from './calendar.factory';
import { createMockUser } from './user.factory';

let calendarMemberIdCounter = 0;

export const resetCalendarMemberFactory = () => {
  calendarMemberIdCounter = 0;
};

export const createMockCalendarMember = (
  overrides: Partial<CalendarMember> = {},
): CalendarMember => {
  const id = overrides.id ?? `calendar-member-${++calendarMemberIdCounter}`;
  const now = new Date();

  return {
    id,
    calendar: overrides.calendar ?? createMockCalendar(),
    user: overrides.user ?? createMockUser(),
    role: overrides.role ?? CalendarRole.VIEWER,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  } as CalendarMember;
};

export const createOwnerCalendarMember = (
  overrides: Partial<CalendarMember> = {},
): CalendarMember => {
  return createMockCalendarMember({
    role: CalendarRole.OWNER,
    ...overrides,
  });
};

export const createEditorCalendarMember = (
  overrides: Partial<CalendarMember> = {},
): CalendarMember => {
  return createMockCalendarMember({
    role: CalendarRole.EDITOR,
    ...overrides,
  });
};
