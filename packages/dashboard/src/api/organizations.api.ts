import { apiClient } from './index';
import type {
  CreateOrganizationDto,
  UpdateOrganizationDto,
  OrganizationResponseDto,
  OrganizationQueryDto,
  MemberOrganizationResponseDto,
  MemberResponseDto,
  MembershipQueryDto,
  UpdateMemberRoleDto,
  CreateInvitationDto,
  InvitationResponseDto,
  InvitationQueryDto,
  PaginatedResponse,
  QuotaResponseDto,
  CreateQuotaDto,
  UpdateQuotaDto,
  AddPluginQuotaDto,
  UpdatePluginQuotaDto,
  PluginQuotaResponseDto,
  AdminOrganizationQueryDto,
  AdminOrganizationResponseDto,
  OrganizationStatsResponseDto,
} from '@/types';

export const organizationsApi = {
  create: async (payload: CreateOrganizationDto): Promise<OrganizationResponseDto> => {
    const { data } = await apiClient.post<OrganizationResponseDto>('/organizations', payload);
    return data;
  },

  findMyOrganizations: async (
    query?: OrganizationQueryDto,
  ): Promise<PaginatedResponse<MemberOrganizationResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<MemberOrganizationResponseDto>>(
      '/organizations/me',
      { params: query },
    );
    return data;
  },

  findAll: async (
    query?: AdminOrganizationQueryDto,
  ): Promise<PaginatedResponse<AdminOrganizationResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<AdminOrganizationResponseDto>>(
      '/organizations',
      { params: query },
    );
    return data;
  },

  findOne: async (organizationId: string): Promise<OrganizationResponseDto> => {
    const { data } = await apiClient.get<OrganizationResponseDto>(
      `/organizations/${organizationId}`,
    );
    return data;
  },

  update: async (
    organizationId: string,
    payload: UpdateOrganizationDto,
  ): Promise<OrganizationResponseDto> => {
    const { data } = await apiClient.patch<OrganizationResponseDto>(
      `/organizations/${organizationId}`,
      payload,
    );
    return data;
  },

  delete: async (organizationId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}`);
  },

  uploadLogo: async (organizationId: string, file: File): Promise<OrganizationResponseDto> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await apiClient.patch<OrganizationResponseDto>(
      `/organizations/${organizationId}/logo`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );

    return data;
  },

  deleteLogo: async (organizationId: string): Promise<OrganizationResponseDto> => {
    const { data } = await apiClient.delete<OrganizationResponseDto>(
      `/organizations/${organizationId}/logo`,
    );
    return data;
  },

  getStats: async (organizationId: string): Promise<OrganizationStatsResponseDto> => {
    const { data } = await apiClient.get<OrganizationStatsResponseDto>(
      `/organizations/${organizationId}/stats`,
    );
    return data;
  },

  listMembers: async (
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

  updateMemberRole: async (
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

  removeMember: async (organizationId: string, memberId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/members/${memberId}`);
  },

  createInvitation: async (
    organizationId: string,
    payload: CreateInvitationDto,
  ): Promise<InvitationResponseDto> => {
    const { data } = await apiClient.post<InvitationResponseDto>(
      `/organizations/${organizationId}/invitations`,
      payload,
    );
    return data;
  },

  listInvitations: async (
    organizationId: string,
    query?: InvitationQueryDto,
  ): Promise<PaginatedResponse<InvitationResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<InvitationResponseDto>>(
      `/organizations/${organizationId}/invitations`,
      { params: query },
    );
    return data;
  },

  revokeInvitation: async (organizationId: string, invitationId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/invitations/${invitationId}`);
  },

  getInvitationCode: async (
    organizationId: string,
    invitationId: string,
  ): Promise<{ code: string }> => {
    const { data } = await apiClient.get<{ code: string }>(
      `/organizations/${organizationId}/invitations/${invitationId}/code`,
    );
    return data;
  },

  getInvitationLink: async (
    organizationId: string,
    invitationId: string,
  ): Promise<{ link: string }> => {
    const { data } = await apiClient.get<{ link: string }>(
      `/organizations/${organizationId}/invitations/${invitationId}/link`,
    );
    return data;
  },

  getQuota: async (organizationId: string): Promise<QuotaResponseDto | null> => {
    const { data } = await apiClient.get<QuotaResponseDto | null>(
      `/organizations/${organizationId}/quota`,
    );
    return data;
  },

  createQuota: async (
    organizationId: string,
    payload: CreateQuotaDto,
  ): Promise<QuotaResponseDto> => {
    const { data } = await apiClient.post<QuotaResponseDto>(
      `/organizations/${organizationId}/quota`,
      payload,
    );
    return data;
  },

  updateQuota: async (
    organizationId: string,
    payload: UpdateQuotaDto,
  ): Promise<QuotaResponseDto> => {
    const { data } = await apiClient.patch<QuotaResponseDto>(
      `/organizations/${organizationId}/quota`,
      payload,
    );
    return data;
  },

  deleteQuota: async (organizationId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/quota`);
  },

  addPluginQuota: async (
    organizationId: string,
    payload: AddPluginQuotaDto,
  ): Promise<PluginQuotaResponseDto> => {
    const { data } = await apiClient.post<PluginQuotaResponseDto>(
      `/organizations/${organizationId}/quota/plugins`,
      payload,
    );
    return data;
  },

  updatePluginQuota: async (
    organizationId: string,
    pluginQuotaId: string,
    payload: UpdatePluginQuotaDto,
  ): Promise<PluginQuotaResponseDto> => {
    const { data } = await apiClient.patch<PluginQuotaResponseDto>(
      `/organizations/${organizationId}/quota/plugins/${pluginQuotaId}`,
      payload,
    );
    return data;
  },

  removePluginQuota: async (organizationId: string, pluginQuotaId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/quota/plugins/${pluginQuotaId}`);
  },
};
