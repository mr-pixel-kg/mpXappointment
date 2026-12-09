import type { MediaResponse } from '@/types/media.types.ts';
import type { OrganizationRole } from './organization.types';
import type { PaginationQueryDto, SortOrder } from './api.types';

export type Theme = 'light' | 'dark' | 'system';

export const Role = {
  ADMIN: 'admin',
  USER: 'user',
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export interface User {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: Role;
  language: string;
  theme: Theme;
  avatar?: MediaResponse | null;
  twoFactorEnabled?: boolean;
  emailVerifiedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserDto {
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  language?: string;
  theme?: Theme;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export const AdminUserSortField = {
  USERNAME: 'username',
  EMAIL: 'email',
  CREATED_AT: 'createdAt',
  ORGANIZATION_COUNT: 'organizationCount',
} as const;

export type AdminUserSortField = (typeof AdminUserSortField)[keyof typeof AdminUserSortField];

export interface AdminUserQueryDto extends PaginationQueryDto {
  role?: Role;
  emailVerified?: boolean;
  createdFrom?: string;
  createdTo?: string;
  sortBy?: AdminUserSortField;
  sortOrder?: SortOrder;
}

export interface AdminUserResponseDto {
  id: string;
  username: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  role: Role;
  avatar?: MediaResponse | null;
  emailVerifiedAt?: string | null;
  organizationCount: number;
  createdAt: string;
}

export interface UserMembershipDto {
  membershipId: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: OrganizationRole;
  joinedAt: string;
}

export interface UserImpersonatorDto {
  id: string;
  username: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}

export interface UserSessionDto {
  id: string;
  browser?: string;
  os?: string;
  device?: string;
  ipAddress?: string;
  createdAt: string;
  expiresAt: string;
  impersonatedBy?: UserImpersonatorDto | null;
}

export interface AdminUserStatsDto {
  totalOrganizations: number;
  ownedOrganizations: number;
  totalCalendars: number;
  totalAppointments: number;
}

export interface AdminUserDetailResponseDto extends AdminUserResponseDto {
  memberships: UserMembershipDto[];
  sessions: UserSessionDto[];
  stats: AdminUserStatsDto;
}

export interface AdminUpdateUserDto {
  role?: Role;
  username?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface AdminPasswordResetResponse {
  success: boolean;
  message: string;
}

export interface AdminInvalidateSessionsResponse {
  invalidatedCount: number;
}
