import { apiClient } from './index';
import type {
  StorageStats,
  StorageByOrganizationItem,
  StorageByOrgQueryDto,
  PaginatedResponse,
} from '@/types';

export const storageApi = {
  getStats: async (organizationId?: string): Promise<StorageStats> => {
    const { data } = await apiClient.get<StorageStats>('/storage/stats', {
      params: organizationId ? { organizationId } : undefined,
    });
    return data;
  },

  getOrganizations: async (
    query?: StorageByOrgQueryDto,
  ): Promise<PaginatedResponse<StorageByOrganizationItem>> => {
    const { data } = await apiClient.get<PaginatedResponse<StorageByOrganizationItem>>(
      '/storage/stats/organizations',
      { params: query },
    );
    return data;
  },
};
