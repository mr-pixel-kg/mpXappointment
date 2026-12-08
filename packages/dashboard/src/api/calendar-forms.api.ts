import { apiClient } from './index';
import type {
  CalendarFormResponseDto,
  CalendarFormQueryDto,
  AttachFormDto,
  UpdateCalendarFormDto,
  PaginatedResponse,
  PromotedLinkResponseDto,
} from '@/types';

export const calendarFormsApi = {
  findAll: async (
    organizationId: string,
    calendarId: string,
    query?: CalendarFormQueryDto,
  ): Promise<PaginatedResponse<CalendarFormResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<CalendarFormResponseDto>>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms`,
      { params: query },
    );
    return data;
  },

  findPromoted: async (
    organizationId: string,
    calendarId: string,
  ): Promise<PromotedLinkResponseDto[]> => {
    const { data } = await apiClient.get<PromotedLinkResponseDto[]>(
      `/organizations/${organizationId}/calendars/${calendarId}/promoted-links`,
    );
    return data;
  },

  attach: async (
    organizationId: string,
    calendarId: string,
    payload: AttachFormDto,
  ): Promise<CalendarFormResponseDto> => {
    const { data } = await apiClient.post<CalendarFormResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms`,
      payload,
    );
    return data;
  },

  findOne: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
  ): Promise<CalendarFormResponseDto> => {
    const { data } = await apiClient.get<CalendarFormResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}`,
    );
    return data;
  },

  update: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    payload: UpdateCalendarFormDto,
  ): Promise<CalendarFormResponseDto> => {
    const { data } = await apiClient.patch<CalendarFormResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}`,
      payload,
    );
    return data;
  },

  detach: async (
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
  ): Promise<void> => {
    await apiClient.delete(
      `/organizations/${organizationId}/calendars/${calendarId}/forms/${calendarFormId}`,
    );
  },
};
