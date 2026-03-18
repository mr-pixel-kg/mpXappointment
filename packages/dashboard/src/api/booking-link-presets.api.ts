import { apiClient } from './index';
import type {
  BookingLinkPresetResponseDto,
  BookingLinkPresetQueryDto,
  CreateBookingLinkPresetDto,
  UpdateBookingLinkPresetDto,
  PaginatedResponse,
} from '@/types';

export const bookingLinkPresetsApi = {
  findAll: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    query?: BookingLinkPresetQueryDto,
  ): Promise<PaginatedResponse<BookingLinkPresetResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<BookingLinkPresetResponseDto>>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}/booking-link-presets`,
      { params: query },
    );
    return data;
  },

  create: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    payload: CreateBookingLinkPresetDto,
  ): Promise<BookingLinkPresetResponseDto> => {
    const { data } = await apiClient.post<BookingLinkPresetResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}/booking-link-presets`,
      payload,
    );
    return data;
  },

  findOne: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    presetId: string,
  ): Promise<BookingLinkPresetResponseDto> => {
    const { data } = await apiClient.get<BookingLinkPresetResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}/booking-link-presets/${presetId}`,
    );
    return data;
  },

  update: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    presetId: string,
    payload: UpdateBookingLinkPresetDto,
  ): Promise<BookingLinkPresetResponseDto> => {
    const { data } = await apiClient.patch<BookingLinkPresetResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}/booking-link-presets/${presetId}`,
      payload,
    );
    return data;
  },

  revoke: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    presetId: string,
  ): Promise<BookingLinkPresetResponseDto> => {
    const { data } = await apiClient.post<BookingLinkPresetResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}/booking-link-presets/${presetId}/revoke`,
    );
    return data;
  },

  remove: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    presetId: string,
  ): Promise<void> => {
    await apiClient.delete(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}/booking-link-presets/${presetId}`,
    );
  },
};
