import type { MediaResponse } from '@/types/media.types.ts';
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
