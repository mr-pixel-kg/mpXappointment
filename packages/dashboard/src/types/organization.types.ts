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
  paid: boolean;
  apiKeysEnabled: boolean;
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
  apiKeysEnabled: boolean;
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
  pluginId: string;
  isProvisioned: boolean;
  provisionedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuotaResponseDto {
  id: string;
  organizationId: string;
  maxUsers: number;
  maxCalendars: number;
  maxForms: number;
  isActive: boolean;
  apiKeysEnabled: boolean;
  plugins: PluginQuotaResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateQuotaDto {
  maxUsers?: number;
  maxCalendars?: number;
  maxForms?: number;
  isActive?: boolean;
  apiKeysEnabled?: boolean;
}

export interface UpdateQuotaDto {
  maxUsers?: number;
  maxCalendars?: number;
  maxForms?: number;
  isActive?: boolean;
  apiKeysEnabled?: boolean;
}

export interface AddPluginQuotaDto {
  pluginId: string;
  isProvisioned?: boolean;
}

export interface UpdatePluginQuotaDto {
  isProvisioned?: boolean;
}

export const AdminOrganizationSortField = {
  NAME: 'name',
  CREATED_AT: 'createdAt',
} as const;

export type AdminOrganizationSortField =
  (typeof AdminOrganizationSortField)[keyof typeof AdminOrganizationSortField];

export interface AdminOrganizationQueryDto extends PaginationQueryDto {
  hasQuota?: boolean;
  quotaActive?: boolean;
  createdFrom?: string;
  createdTo?: string;
  sortBy?: AdminOrganizationSortField;
  sortOrder?: SortOrder;
}

export interface AdminQuotaSummaryDto {
  id: string;
  maxUsers: number;
  maxCalendars: number;
  isActive: boolean;
  pluginCount: number;
}

export interface AdminOrganizationResponseDto {
  id: string;
  name: string;
  slug: string;
  logo?: MediaResponse | null;
  quota?: AdminQuotaSummaryDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationStatsResponseDto {
  memberCount: number;
  calendarCount: number;
  formCount: number;
  appointmentCount: number;
}
