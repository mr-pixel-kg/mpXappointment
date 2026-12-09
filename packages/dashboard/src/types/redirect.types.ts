import type { PaginationQueryDto } from './api.types';

export type SlugRedirectSegment = 'organization' | 'calendar' | 'booking_form';

export type SlugRedirectOrigin = 'auto' | 'manual';

export type SlugRedirectTargetType = 'organization' | 'calendar' | 'calendar_form' | 'form';

export interface SlugRedirectScopeDto {
  calendarId: string;
  calendarName: string;
  calendarSlug: string;
}

export interface SlugRedirectTargetDto {
  type: SlugRedirectTargetType;
  id: string;
  name: string;
}

export interface SlugRedirectResponseDto {
  id: string;
  segment: SlugRedirectSegment;
  origin: SlugRedirectOrigin;
  organizationId: string;
  sourceSlug: string;
  sourcePath: string;
  targetPath: string;
  scope: SlugRedirectScopeDto | null;
  target: SlugRedirectTargetDto;
  isActive: boolean;
  isShadowed: boolean;
  hitCount: number;
  lastHitAt: string | null;
  createdAt: string;
}

export interface SlugRedirectQueryDto extends PaginationQueryDto {
  organizationId?: string;
  calendarId?: string;
  segment?: SlugRedirectSegment;
  origin?: SlugRedirectOrigin;
}

export interface CreateSlugRedirectDto {
  organizationId: string;
  segment: SlugRedirectSegment;
  targetCalendarId?: string;
  targetCalendarFormId?: string;
  targetFormId?: string;
  sourceSlug: string;
}

export interface UpdateSlugRedirectDto {
  isActive: boolean;
}
