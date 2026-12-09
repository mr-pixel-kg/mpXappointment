import { createMockAppointment, createMockCalendar } from '../../../test/factories';
import type { GroupBookingLink } from '../../group-booking-links/entities/group-booking-link.entity';
import { GroupBookingTitleMode } from '../../group-booking-links/enums/group-booking-title-mode.enum';
import type { AppointmentGroup } from '../entities/appointment-group.entity';
import { AppointmentGroupRole } from '../enums/appointment-group-role.enum';
import { orderedGroupMembers, resolveGroupTitle } from './group-members';

describe('group members', () => {
  const member = (name: string, groupRole: AppointmentGroupRole) =>
    createMockAppointment({ calendar: createMockCalendar({ name }), groupRole });

  const withGroup = (
    link: Partial<GroupBookingLink> | null,
    members = [
      member('Ben', AppointmentGroupRole.PARTICIPANT),
      member('Zoe', AppointmentGroupRole.HOST),
      member('Anna', AppointmentGroupRole.PARTICIPANT),
    ],
  ) =>
    createMockAppointment({
      group: {
        id: 'group-1',
        groupBookingLink: link as GroupBookingLink | null,
        appointments: members,
      } as AppointmentGroup,
      groupRole: AppointmentGroupRole.HOST,
    });

  it('orders the host first and participants by calendar name', () => {
    const names = orderedGroupMembers(withGroup(null)).map((entry) => entry.calendar.name);

    expect(names).toEqual(['Zoe', 'Anna', 'Ben']);
  });

  it('returns no members and no title without a group', () => {
    const appointment = createMockAppointment();

    expect(orderedGroupMembers(appointment)).toEqual([]);
    expect(resolveGroupTitle(appointment)).toBeNull();
  });

  it('joins member names in the requested locale', () => {
    const appointment = withGroup({ titleMode: GroupBookingTitleMode.AUTO, customTitle: null });

    expect(resolveGroupTitle(appointment)).toBe('Zoe, Anna und Ben');
    expect(resolveGroupTitle(appointment, 'en')).toBe('Zoe, Anna, and Ben');
  });

  it('uses the custom title when the link asks for one', () => {
    const appointment = withGroup({
      titleMode: GroupBookingTitleMode.CUSTOM,
      customTitle: '  Onboarding call  ',
    });

    expect(resolveGroupTitle(appointment)).toBe('Onboarding call');
  });

  it('falls back to member names when the custom title is blank or the link is gone', () => {
    expect(
      resolveGroupTitle(withGroup({ titleMode: GroupBookingTitleMode.CUSTOM, customTitle: ' ' })),
    ).toBe('Zoe, Anna und Ben');
    expect(resolveGroupTitle(withGroup(null))).toBe('Zoe, Anna und Ben');
  });
});
