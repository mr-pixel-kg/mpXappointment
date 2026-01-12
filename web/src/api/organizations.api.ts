import { apiClient } from './index';
import type {
  CreateOrganizationDto,
  UpdateOrganizationDto,
  OrganizationResponseDto,
  MemberOrganizationResponseDto,
  MemberResponseDto,
  UpdateMemberRoleDto,
  CreateInvitationDto,
  InvitationResponseDto,
} from '@/types';

export const organizationsApi = {
  create: async (payload: CreateOrganizationDto): Promise<OrganizationResponseDto> => {
    const { data } = await apiClient.post<OrganizationResponseDto>('/organizations', payload);
    return data;
  },

  findAll: async (): Promise<MemberOrganizationResponseDto[]> => {
    const { data } = await apiClient.get<MemberOrganizationResponseDto[]>('/organizations');
    return data;
  },

  findOne: async (id: string): Promise<OrganizationResponseDto> => {
    const { data } = await apiClient.get<OrganizationResponseDto>(`/organizations/${id}`);
    return data;
  },

  update: async (id: string, payload: UpdateOrganizationDto): Promise<OrganizationResponseDto> => {
    const { data } = await apiClient.patch<OrganizationResponseDto>(
      `/organizations/${id}`,
      payload,
    );
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/organizations/${id}`);
  },

  uploadLogo: async (id: string, file: File): Promise<OrganizationResponseDto> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await apiClient.patch<OrganizationResponseDto>(
      `/organizations/${id}/logo`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );

    return data;
  },

  deleteLogo: async (id: string): Promise<OrganizationResponseDto> => {
    const { data } = await apiClient.delete<OrganizationResponseDto>(`/organizations/${id}/logo`);
    return data;
  },

  listMembers: async (id: string): Promise<MemberResponseDto[]> => {
    const { data } = await apiClient.get<MemberResponseDto[]>(`/organizations/${id}/members`);
    return data;
  },

  leave: async (id: string): Promise<void> => {
    await apiClient.delete(`/organizations/${id}/members/me`);
  },

  updateMemberRole: async (
    id: string,
    memberId: string,
    payload: UpdateMemberRoleDto,
  ): Promise<MemberResponseDto> => {
    const { data } = await apiClient.patch<MemberResponseDto>(
      `/organizations/${id}/members/${memberId}`,
      payload,
    );
    return data;
  },

  removeMember: async (id: string, memberId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${id}/members/${memberId}`);
  },

  createInvitation: async (
    id: string,
    payload: CreateInvitationDto,
  ): Promise<InvitationResponseDto> => {
    const { data } = await apiClient.post<InvitationResponseDto>(
      `/organizations/${id}/invitations`,
      payload,
    );
    return data;
  },

  listInvitations: async (id: string): Promise<InvitationResponseDto[]> => {
    const { data } = await apiClient.get<InvitationResponseDto[]>(
      `/organizations/${id}/invitations`,
    );
    return data;
  },

  revokeInvitation: async (id: string, invitationId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${id}/invitations/${invitationId}`);
  },
};
