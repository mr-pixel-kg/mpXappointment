import type { PaginationQueryDto, SortOrder } from './api.types';
import type { MediaResponse } from './media.types';
import type { TagResponseDto } from './tag.types';
import type { IANATimezone } from './timezone.types';
import type { User } from './user.types';

export const CalendarRole = {
  OWNER: 'owner',
  EDITOR: 'editor',
  VIEWER: 'viewer',
} as const;

export type CalendarRole = (typeof CalendarRole)[keyof typeof CalendarRole];

export const CalendarVisibility = {
  PRIVATE: 'private',
  ORGANIZATION: 'organization',
} as const;

export type CalendarVisibility = (typeof CalendarVisibility)[keyof typeof CalendarVisibility];

export interface CalendarMemberPreview {
  id: string;
  role: CalendarRole;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: { url: string } | null;
  };
}

export interface CalendarResponseDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  visibility: CalendarVisibility;
  isActive: boolean;
  timezone: IANATimezone;
  organizationId: string;
  role: CalendarRole | null;
  accessRole?: CalendarRole | null;
  tags?: TagResponseDto[];
  members?: CalendarMemberPreview[];
  promotedLinkCount?: number;
  avatar?: MediaResponse | null;
  bufferBeforeMin: number;
  bufferAfterMin: number;
  minBookingNoticeMin: number;
  maxAdvanceBookingDays: number | null;
  allowCancellation: boolean;
  cancellationCutoffMin: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCalendarDto {
  name: string;
  slug?: string;
  description?: string;
  color?: string;
  visibility?: CalendarVisibility;
  isActive?: boolean;
  timezone?: IANATimezone;
  tagIds?: string[];
  bufferBeforeMin?: number;
  bufferAfterMin?: number;
  minBookingNoticeMin?: number;
  maxAdvanceBookingDays?: number | null;
  allowCancellation?: boolean;
  cancellationCutoffMin?: number | null;
}

export interface UpdateCalendarDto {
  name?: string;
  slug?: string;
  description?: string;
  color?: string;
  visibility?: CalendarVisibility;
  isActive?: boolean;
  timezone?: IANATimezone;
  tagIds?: string[];
  bufferBeforeMin?: number;
  bufferAfterMin?: number;
  minBookingNoticeMin?: number;
  maxAdvanceBookingDays?: number | null;
  allowCancellation?: boolean;
  cancellationCutoffMin?: number | null;
}

export const CalendarSortField = {
  NAME: 'name',
  CREATED_AT: 'created_at',
  UPDATED_AT: 'updated_at',
} as const;

export type CalendarSortField = (typeof CalendarSortField)[keyof typeof CalendarSortField];

export interface CalendarQueryDto extends PaginationQueryDto {
  sort?: CalendarSortField;
  order?: SortOrder;
  visibility?: CalendarVisibility;
  isActive?: boolean;
  role?: CalendarRole;
  tagIds?: string[];
}

export const AdminCalendarSortField = {
  NAME: 'name',
  CREATED_AT: 'createdAt',
} as const;

export type AdminCalendarSortField =
  (typeof AdminCalendarSortField)[keyof typeof AdminCalendarSortField];

export interface AdminCalendarQueryDto extends PaginationQueryDto {
  organizationId?: string;
  visibility?: CalendarVisibility;
  isActive?: boolean;
  createdFrom?: string;
  createdTo?: string;
  sortBy?: AdminCalendarSortField;
  sortOrder?: SortOrder;
}

export interface AdminCalendarResponseDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  visibility: CalendarVisibility;
  isActive: boolean;
  timezone: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  avatar: MediaResponse | null;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarMemberResponseDto {
  id: string;
  calendarId: string;
  user: User;
  role: CalendarRole;
  createdAt: string;
  updatedAt: string;
}

export interface AddCalendarMemberDto {
  userId: string;
  role?: CalendarRole;
}

export interface UpdateCalendarMemberDto {
  role: CalendarRole;
}

export const CalendarMemberSortField = {
  ROLE: 'role',
  NAME: 'name',
  CREATED_AT: 'created_at',
} as const;

export type CalendarMemberSortField =
  (typeof CalendarMemberSortField)[keyof typeof CalendarMemberSortField];

export interface CalendarMemberQueryDto extends PaginationQueryDto {
  sort?: CalendarMemberSortField;
  order?: SortOrder;
}
