import type { PaginationQueryDto, SortOrder } from './api.types';
import type { OrganizationRole } from './organization.types';
import type { User } from './user.types';

export interface MemberResponseDto {
  id: string;
  organizationId: string;
  role: OrganizationRole;
  createdAt: string;
  updatedAt: string;
  user: User;
}

export interface UpdateMemberRoleDto {
  role: OrganizationRole;
}

export interface AddOrganizationMemberDto {
  userId: string;
  role?: OrganizationRole;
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
