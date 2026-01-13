import type { MediaResponse } from '@/types/media.types.ts';
import type { PaginationQueryDto, SortOrder } from './api.types';

export const OrganizationRole = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member',
} as const;

export type OrganizationRole = (typeof OrganizationRole)[keyof typeof OrganizationRole];

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logo?: MediaResponse | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationResponseDto extends Organization {
  ownerId: string;
}

export interface MemberOrganizationResponseDto {
  id: string;
  name: string;
  slug: string;
  logo?: MediaResponse | null;
  role: OrganizationRole;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrganizationDto {
  name: string;
  slug: string;
}

export interface UpdateOrganizationDto {
  name?: string;
  slug?: string;
  ownerId?: string;
}

export const OrganizationSortField = {
  NAME: 'name',
  CREATED_AT: 'created_at',
} as const;

export type OrganizationSortField =
  (typeof OrganizationSortField)[keyof typeof OrganizationSortField];

export interface OrganizationQueryDto extends PaginationQueryDto {
  sort?: OrganizationSortField;
  order?: SortOrder;
}
