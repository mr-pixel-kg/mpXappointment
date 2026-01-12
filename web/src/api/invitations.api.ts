import { apiClient } from './index';
import type { InvitationResponseDto, CreateInvitationDto, MemberResponseDto } from '@/types';

export const invitationApi = {
  create: async (
    organizationId: string,
    payload: CreateInvitationDto,
  ): Promise<InvitationResponseDto> => {
    const { data } = await apiClient.post<InvitationResponseDto>(
      `/organizations/${organizationId}/invitations`,
      payload,
    );
    return data;
  },

  list: async (organizationId: string): Promise<InvitationResponseDto[]> => {
    const { data } = await apiClient.get<InvitationResponseDto[]>(
      `/organizations/${organizationId}/invitations`,
    );
    return data;
  },

  revoke: async (organizationId: string, invitationId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/invitations/${invitationId}`);
  },

  accept: async (token: string): Promise<MemberResponseDto> => {
    const { data } = await apiClient.post<MemberResponseDto>(`/invitations/${token}/accept`);
    return data;
  },
};
