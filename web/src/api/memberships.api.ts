import { apiClient } from './index';
import type {
  AddOrganizationMemberDto,
  MemberResponseDto,
  MembershipQueryDto,
  PaginatedResponse,
  UpdateMemberRoleDto,
} from '@/types';

export const membershipApi = {
  list: async (
    organizationId: string,
    query?: MembershipQueryDto,
  ): Promise<PaginatedResponse<MemberResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<MemberResponseDto>>(
      `/organizations/${organizationId}/members`,
      { params: query },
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

  transferOwnership: async (organizationId: string, memberId: string): Promise<void> => {
    await apiClient.post(`/organizations/${organizationId}/members/${memberId}/transfer-ownership`);
  },

  add: async (
    organizationId: string,
    payload: AddOrganizationMemberDto,
  ): Promise<MemberResponseDto> => {
    const { data } = await apiClient.post<MemberResponseDto>(
      `/organizations/${organizationId}/members`,
      payload,
    );
    return data;
  },
};
