import { apiClient } from './index';
import type {
  InvitationResponseDto,
  InvitationQueryDto,
  CreateInvitationDto,
  AcceptByCodeDto,
  MemberResponseDto,
  PaginatedResponse,
} from '@/types';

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

  list: async (
    organizationId: string,
    query?: InvitationQueryDto,
  ): Promise<PaginatedResponse<InvitationResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<InvitationResponseDto>>(
      `/organizations/${organizationId}/invitations`,
      { params: query },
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

  acceptByCode: async (payload: AcceptByCodeDto): Promise<MemberResponseDto> => {
    const { data } = await apiClient.post<MemberResponseDto>(
      '/invitations/accept-by-code',
      payload,
    );
    return data;
  },
};
