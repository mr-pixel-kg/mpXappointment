import type { MediaResponse } from '@/types/media.types.ts';
import type { PaginationQueryDto, SortOrder } from './api.types';
import type { PluginId } from './plugin.types';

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
  paid: boolean;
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
  paid: boolean;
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

export interface PluginQuotaResponseDto {
  id: string;
  pluginId: PluginId;
  isEnabled: boolean;
  provisionedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuotaResponseDto {
  id: string;
  organizationId: string;
  maxUsers: number;
  maxCalendars: number;
  isActive: boolean;
  plugins: PluginQuotaResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateQuotaDto {
  maxUsers?: number;
  maxCalendars?: number;
  isActive?: boolean;
}

export interface UpdateQuotaDto {
  maxUsers?: number;
  maxCalendars?: number;
  isActive?: boolean;
}

export interface AddPluginQuotaDto {
  pluginId: PluginId;
  isEnabled?: boolean;
}

export interface UpdatePluginQuotaDto {
  isEnabled?: boolean;
}
