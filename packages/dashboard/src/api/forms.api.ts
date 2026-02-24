import { apiClient } from './index';
import type {
  AdminFormQueryDto,
  AdminFormResponseDto,
  FormResponseDto,
  CreateFormDto,
  UpdateFormDto,
  FormQueryDto,
  FormMemberResponseDto,
  AddFormMemberDto,
  UpdateFormMemberDto,
  FormMemberQueryDto,
  PaginatedResponse,
} from '@/types';

export const formsApi = {
  findAllAdmin: async (
    query?: AdminFormQueryDto,
  ): Promise<PaginatedResponse<AdminFormResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<AdminFormResponseDto>>('/forms', {
      params: query,
    });
    return data;
  },

  create: async (organizationId: string, payload: CreateFormDto): Promise<FormResponseDto> => {
    const { data } = await apiClient.post<FormResponseDto>(
      `/organizations/${organizationId}/forms`,
      payload,
    );
    return data;
  },

  findAll: async (
    organizationId: string,
    query?: FormQueryDto,
  ): Promise<PaginatedResponse<FormResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<FormResponseDto>>(
      `/organizations/${organizationId}/forms`,
      { params: query },
    );
    return data;
  },

  findOne: async (organizationId: string, formId: string): Promise<FormResponseDto> => {
    const { data } = await apiClient.get<FormResponseDto>(
      `/organizations/${organizationId}/forms/${formId}`,
    );
    return data;
  },

  findBySlug: async (organizationId: string, slug: string): Promise<FormResponseDto> => {
    const { data } = await apiClient.get<FormResponseDto>(
      `/organizations/${organizationId}/forms/by-slug/${slug}`,
    );
    return data;
  },

  update: async (
    organizationId: string,
    formId: string,
    payload: UpdateFormDto,
  ): Promise<FormResponseDto> => {
    const { data } = await apiClient.patch<FormResponseDto>(
      `/organizations/${organizationId}/forms/${formId}`,
      payload,
    );
    return data;
  },

  delete: async (organizationId: string, formId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/forms/${formId}`);
  },

  listMembers: async (
    organizationId: string,
    formId: string,
    query?: FormMemberQueryDto,
  ): Promise<PaginatedResponse<FormMemberResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<FormMemberResponseDto>>(
      `/organizations/${organizationId}/forms/${formId}/members`,
      { params: query },
    );
    return data;
  },

  addMember: async (
    organizationId: string,
    formId: string,
    payload: AddFormMemberDto,
  ): Promise<FormMemberResponseDto> => {
    const { data } = await apiClient.post<FormMemberResponseDto>(
      `/organizations/${organizationId}/forms/${formId}/members`,
      payload,
    );
    return data;
  },

  updateMemberRole: async (
    organizationId: string,
    formId: string,
    memberId: string,
    payload: UpdateFormMemberDto,
  ): Promise<FormMemberResponseDto> => {
    const { data } = await apiClient.patch<FormMemberResponseDto>(
      `/organizations/${organizationId}/forms/${formId}/members/${memberId}`,
      payload,
    );
    return data;
  },

  removeMember: async (organizationId: string, formId: string, memberId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/forms/${formId}/members/${memberId}`);
  },

  leave: async (organizationId: string, formId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/forms/${formId}/members/me`);
  },

  getSchema: async (
    organizationId: string,
    formId: string,
  ): Promise<{ id: string; schema: Record<string, unknown> | null; updatedAt: string }> => {
    const { data } = await apiClient.get<{
      id: string;
      schema: Record<string, unknown> | null;
      updatedAt: string;
    }>(`/organizations/${organizationId}/forms/${formId}/schema`);
    return data;
  },

  uploadFavicon: async (
    organizationId: string,
    formId: string,
    file: File,
  ): Promise<FormResponseDto> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<FormResponseDto>(
      `/organizations/${organizationId}/forms/${formId}/favicon`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },

  deleteFavicon: async (organizationId: string, formId: string): Promise<FormResponseDto> => {
    const { data } = await apiClient.delete<FormResponseDto>(
      `/organizations/${organizationId}/forms/${formId}/favicon`,
    );
    return data;
  },

  updateSchema: async (
    organizationId: string,
    formId: string,
    schema: Record<string, unknown>,
  ): Promise<{ id: string; schema: Record<string, unknown> | null; updatedAt: string }> => {
    const { data } = await apiClient.patch<{
      id: string;
      schema: Record<string, unknown> | null;
      updatedAt: string;
    }>(`/organizations/${organizationId}/forms/${formId}/schema`, { schema });
    return data;
  },
};
