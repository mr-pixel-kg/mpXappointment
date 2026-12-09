import { apiClient } from './index';
import type {
  CreateSlugRedirectDto,
  PaginatedResponse,
  SlugRedirectQueryDto,
  SlugRedirectResponseDto,
  UpdateSlugRedirectDto,
} from '@/types';

export const redirectsApi = {
  findAll: async (
    query?: SlugRedirectQueryDto,
  ): Promise<PaginatedResponse<SlugRedirectResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<SlugRedirectResponseDto>>('/redirects', {
      params: query,
    });
    return data;
  },

  create: async (payload: CreateSlugRedirectDto): Promise<SlugRedirectResponseDto> => {
    const { data } = await apiClient.post<SlugRedirectResponseDto>('/redirects', payload);
    return data;
  },

  update: async (
    redirectId: string,
    payload: UpdateSlugRedirectDto,
  ): Promise<SlugRedirectResponseDto> => {
    const { data } = await apiClient.patch<SlugRedirectResponseDto>(
      `/redirects/${redirectId}`,
      payload,
    );
    return data;
  },

  remove: async (redirectId: string): Promise<void> => {
    await apiClient.delete(`/redirects/${redirectId}`);
  },
};
