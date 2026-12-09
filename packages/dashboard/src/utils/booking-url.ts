import type { OrgBookingInstanceResponseDto } from '@/types';

export function buildBookingUrl(
  instance: OrgBookingInstanceResponseDto,
  orgSlug: string,
  calendarSlug: string,
  calendarFormSlug: string,
): string {
  const baseUrl = instance.baseUrl.replace(/\/+$/, '');
  return instance.organizationSlug === null
    ? `${baseUrl}/${orgSlug}/${calendarSlug}/${calendarFormSlug}`
    : `${baseUrl}/${calendarSlug}/${calendarFormSlug}`;
}

export function buildGroupBookingUrl(
  instance: OrgBookingInstanceResponseDto,
  token: string,
): string {
  const baseUrl = instance.baseUrl.replace(/\/+$/, '');
  return `${baseUrl}/g/${token}`;
}
