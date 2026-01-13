import type { MediaResponse } from '@/types/media.types.ts';
import type { PaginationQueryDto, SortOrder } from './api.types';
import type { OrganizationRole } from './organization.types';

export interface MemberUser {
  id: string;
  username: string;
  email: string;
  avatar?: MediaResponse | null;
}

export interface MemberResponseDto {
  id: string;
  userId: string;
  organizationId: string;
  role: OrganizationRole;
  createdAt: string;
  updatedAt: string;
  user: MemberUser;
}

export interface UpdateMemberRoleDto {
  role: OrganizationRole;
}

export const MembershipSortField = {
  ROLE: 'role',
  NAME: 'name',
  CREATED_AT: 'created_at',
} as const;

export type MembershipSortField = (typeof MembershipSortField)[keyof typeof MembershipSortField];

export interface MembershipQueryDto extends PaginationQueryDto {
  sort?: MembershipSortField;
  order?: SortOrder;
}
