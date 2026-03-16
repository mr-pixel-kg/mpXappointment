import { apiClient } from './index';
import type { TagResponseDto, UpdateTagsDto, TagQueryDto } from '@/types';

export const tagsApi = {
  findAll: async (organizationId: string, query?: TagQueryDto): Promise<TagResponseDto[]> => {
    const { data } = await apiClient.get<TagResponseDto[]>(
      `/organizations/${organizationId}/tags`,
      { params: query },
    );
    return data;
  },

  update: async (organizationId: string, payload: UpdateTagsDto): Promise<TagResponseDto[]> => {
    const { data } = await apiClient.put<TagResponseDto[]>(
      `/organizations/${organizationId}/tags`,
      payload,
    );
    return data;
  },
};
