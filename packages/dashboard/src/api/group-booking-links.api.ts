import { apiClient } from './index';
import type {
  CreateGroupBookingLinkDto,
  GroupBookingLinkResponseDto,
  UpdateGroupBookingLinkDto,
} from '@/types';

export const groupBookingLinksApi = {
  findAll: async (organizationId: string): Promise<GroupBookingLinkResponseDto[]> => {
    const { data } = await apiClient.get<GroupBookingLinkResponseDto[]>(
      `/organizations/${organizationId}/group-booking-links`,
    );
    return data;
  },

  create: async (
    organizationId: string,
    payload: CreateGroupBookingLinkDto,
  ): Promise<GroupBookingLinkResponseDto> => {
    const { data } = await apiClient.post<GroupBookingLinkResponseDto>(
      `/organizations/${organizationId}/group-booking-links`,
      payload,
    );
    return data;
  },

  findOne: async (organizationId: string, linkId: string): Promise<GroupBookingLinkResponseDto> => {
    const { data } = await apiClient.get<GroupBookingLinkResponseDto>(
      `/organizations/${organizationId}/group-booking-links/${linkId}`,
    );
    return data;
  },

  update: async (
    organizationId: string,
    linkId: string,
    payload: UpdateGroupBookingLinkDto,
  ): Promise<GroupBookingLinkResponseDto> => {
    const { data } = await apiClient.patch<GroupBookingLinkResponseDto>(
      `/organizations/${organizationId}/group-booking-links/${linkId}`,
      payload,
    );
    return data;
  },

  remove: async (organizationId: string, linkId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/group-booking-links/${linkId}`);
  },
};
