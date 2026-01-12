import { apiClient } from './index';
import type { MemberResponseDto, UpdateMemberRoleDto } from '@/types';

export const membershipApi = {
  list: async (organizationId: string): Promise<MemberResponseDto[]> => {
    const { data } = await apiClient.get<MemberResponseDto[]>(
      `/organizations/${organizationId}/members`,
    );
    return data;
  },

  leave: async (organizationId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/members/me`);
  },

  updateRole: async (
    organizationId: string,
    memberId: string,
    payload: UpdateMemberRoleDto,
  ): Promise<MemberResponseDto> => {
    const { data } = await apiClient.patch<MemberResponseDto>(
      `/organizations/${organizationId}/members/${memberId}`,
      payload,
    );
    return data;
  },

  remove: async (organizationId: string, memberId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/members/${memberId}`);
  },
};
