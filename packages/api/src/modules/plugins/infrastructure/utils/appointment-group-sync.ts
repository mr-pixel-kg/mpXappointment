import { AppointmentGroupRole } from '../../../appointments/enums/appointment-group-role.enum';
import type { AppointmentEventData } from '../interfaces/appointment-event.types';

export enum GroupSyncRole {
  STANDALONE = 'standalone',
  HOST = 'host',
  PARTICIPANT = 'participant',
  PARTICIPANT_FALLBACK = 'participant_fallback',
}

export function resolveGroupSyncRole(data: AppointmentEventData): GroupSyncRole {
  const group = data.group;
  if (!group) {
    return GroupSyncRole.STANDALONE;
  }
  if (group.role === AppointmentGroupRole.HOST) {
    return GroupSyncRole.HOST;
  }
  return group.hostSyncConnected ? GroupSyncRole.PARTICIPANT : GroupSyncRole.PARTICIPANT_FALLBACK;
}

export function shouldInviteCustomer(
  data: AppointmentEventData,
  inviteAttendees?: boolean,
): boolean {
  if (!inviteAttendees) {
    return false;
  }
  const role = resolveGroupSyncRole(data);
  return role !== GroupSyncRole.PARTICIPANT && role !== GroupSyncRole.PARTICIPANT_FALLBACK;
}

export function groupParticipantEmails(data: AppointmentEventData): string[] {
  if (resolveGroupSyncRole(data) !== GroupSyncRole.HOST) {
    return [];
  }
  return (data.group?.participants ?? []).flatMap((participant) => participant.emails);
}
