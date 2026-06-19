import { apiClient } from './index';
import type {
  ApiKeyCreatedResponseDto,
  ApiKeyQueryDto,
  ApiKeyResponseDto,
  CreateApiKeyDto,
  PaginatedResponse,
} from '@/types';

export const apiKeysApi = {
  findAll: async (
    organizationId: string,
    query?: ApiKeyQueryDto,
  ): Promise<PaginatedResponse<ApiKeyResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<ApiKeyResponseDto>>(
      `/organizations/${organizationId}/api-keys`,
      { params: query },
    );
    return data;
  },

  create: async (
    organizationId: string,
    payload: CreateApiKeyDto,
  ): Promise<ApiKeyCreatedResponseDto> => {
    const { data } = await apiClient.post<ApiKeyCreatedResponseDto>(
      `/organizations/${organizationId}/api-keys`,
      payload,
    );
    return data;
  },

  revoke: async (organizationId: string, keyId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/api-keys/${keyId}`);
  },

  remove: async (organizationId: string, keyId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/api-keys/${keyId}/permanent`);
  },
};
