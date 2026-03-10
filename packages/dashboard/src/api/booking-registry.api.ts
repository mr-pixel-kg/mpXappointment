import { apiClient } from './index';
import type {
  BookingInstanceResponseDto,
  BookingInstanceQueryDto,
  BookingRegistryStatsDto,
  OrgBookingInstanceResponseDto,
  PaginatedResponse,
} from '@/types';

export const bookingRegistryApi = {
  findAll: async (
    query?: BookingInstanceQueryDto,
  ): Promise<PaginatedResponse<BookingInstanceResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<BookingInstanceResponseDto>>(
      '/booking-registry',
      { params: query },
    );
    return data;
  },

  getStats: async (): Promise<BookingRegistryStatsDto> => {
    const { data } = await apiClient.get<BookingRegistryStatsDto>('/booking-registry/stats');
    return data;
  },

  findById: async (id: string): Promise<BookingInstanceResponseDto> => {
    const { data } = await apiClient.get<BookingInstanceResponseDto>(`/booking-registry/${id}`);
    return data;
  },

  decommission: async (id: string): Promise<{ success: boolean }> => {
    const { data } = await apiClient.patch<{ success: boolean }>(
      `/booking-registry/${id}/decommission`,
    );
    return data;
  },

  findByOrganization: async (organizationId: string): Promise<OrgBookingInstanceResponseDto[]> => {
    const { data } = await apiClient.get<OrgBookingInstanceResponseDto[]>(
      `/organizations/${organizationId}/booking-instances`,
    );
    return data;
  },
};
