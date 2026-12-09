import { GroupBookingTitleMode } from '../../group-booking-links/enums/group-booking-title-mode.enum';
import type { Appointment } from '../entities/appointment.entity';
import { AppointmentGroupRole } from '../enums/appointment-group-role.enum';

const DEFAULT_TITLE_LOCALE = 'de';

export function orderedGroupMembers(appointment: Appointment): Appointment[] {
  const members = appointment.group?.appointments ?? [];
  return [...members].sort((a, b) => {
    const aHost = a.groupRole === AppointmentGroupRole.HOST ? 0 : 1;
    const bHost = b.groupRole === AppointmentGroupRole.HOST ? 0 : 1;
    if (aHost !== bHost) {
      return aHost - bHost;
    }
    return (a.calendar?.name ?? '').localeCompare(b.calendar?.name ?? '');
  });
}

export function resolveGroupTitle(
  appointment: Appointment,
  locale: string = DEFAULT_TITLE_LOCALE,
): string | null {
  const group = appointment.group;
  if (!group) {
    return null;
  }

  const link = group.groupBookingLink;
  const customTitle = link?.customTitle?.trim();
  if (link?.titleMode === GroupBookingTitleMode.CUSTOM && customTitle) {
    return customTitle;
  }

  const names = orderedGroupMembers(appointment)
    .map((member) => member.calendar?.name)
    .filter((name): name is string => Boolean(name));

  if (names.length === 0) {
    return null;
  }

  return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(names);
}
