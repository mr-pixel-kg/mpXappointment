import type { Calendar } from '../../modules/calendars/entities/calendar.entity';
import type { GroupBookingLink } from '../../modules/group-booking-links/entities/group-booking-link.entity';
import type { GroupBookingLinkParticipant } from '../../modules/group-booking-links/entities/group-booking-link-participant.entity';
import { GroupBookingTitleMode } from '../../modules/group-booking-links/enums/group-booking-title-mode.enum';
import { createMockCalendar } from './calendar.factory';
import { createMockCalendarForm } from './calendar-form.factory';
import { createMockForm } from './form.factory';
import { createMockOrganization } from './organization.factory';

let groupBookingLinkIdCounter = 0;

export const resetGroupBookingLinkFactory = () => {
  groupBookingLinkIdCounter = 0;
};

export const TIMED_FORM_SCHEMA = {
  steps: [{ id: 'when', type: 'template', templateType: 'DateTimeSelect', title: 'When' }],
};

export const createMockGroupBookingLinkParticipant = (
  calendar: Calendar,
  position: number,
): GroupBookingLinkParticipant =>
  ({
    id: `participant-${calendar.id}`,
    calendar,
    position,
  }) as GroupBookingLinkParticipant;

export const createMockGroupBookingLink = (
  overrides: Partial<GroupBookingLink> = {},
): GroupBookingLink => {
  const id = overrides.id ?? `group-link-${++groupBookingLinkIdCounter}`;
  const now = new Date();
  const organization = overrides.organization ?? createMockOrganization();

  return {
    id,
    organization,
    hostCalendarForm:
      overrides.hostCalendarForm ??
      createMockCalendarForm({
        calendar: createMockCalendar({ organization }),
        form: createMockForm({ schema: TIMED_FORM_SCHEMA }),
      }),
    participants:
      overrides.participants ??
      [createMockCalendar({ organization })].map((calendar, position) =>
        createMockGroupBookingLinkParticipant(calendar, position),
      ),
    token: overrides.token ?? `token-${groupBookingLinkIdCounter}`,
    titleMode: overrides.titleMode ?? GroupBookingTitleMode.AUTO,
    customTitle: 'customTitle' in overrides ? (overrides.customTitle ?? null) : null,
    description: 'description' in overrides ? (overrides.description ?? null) : null,
    showAvatars: overrides.showAvatars ?? true,
    bookingCount: overrides.bookingCount ?? 0,
    lastBookedAt: overrides.lastBookedAt ?? null,
    createdBy: 'createdBy' in overrides ? (overrides.createdBy ?? null) : null,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    deletedAt: overrides.deletedAt ?? null,
  };
};
