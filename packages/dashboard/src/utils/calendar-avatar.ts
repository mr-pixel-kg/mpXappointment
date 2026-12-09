import type { AvatarGroupItem } from '@/components/ui/avatar';
import type { GroupBookingLinkCalendarDto } from '@/types';

export const FALLBACK_CALENDAR_COLOR = '#6b7280';

export function getCalendarInitials(name: string): string {
  return name.slice(0, 2).toUpperCase();
}

export function toCalendarAvatarItem(calendar: GroupBookingLinkCalendarDto): AvatarGroupItem {
  return {
    id: calendar.id,
    imageUrl: calendar.avatarUrl,
    fallback: getCalendarInitials(calendar.name),
    color: calendar.color || FALLBACK_CALENDAR_COLOR,
    title: calendar.name,
  };
}
