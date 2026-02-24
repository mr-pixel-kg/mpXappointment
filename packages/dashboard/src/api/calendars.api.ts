import { apiClient } from './index';
import type {
  AdminCalendarQueryDto,
  AdminCalendarResponseDto,
  CalendarResponseDto,
  CreateCalendarDto,
  UpdateCalendarDto,
  CalendarQueryDto,
  CalendarMemberResponseDto,
  AddCalendarMemberDto,
  UpdateCalendarMemberDto,
  CalendarMemberQueryDto,
  PaginatedResponse,
} from '@/types';

export const calendarsApi = {
  findAllAdmin: async (
    query?: AdminCalendarQueryDto,
  ): Promise<PaginatedResponse<AdminCalendarResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<AdminCalendarResponseDto>>(
      '/calendars',
      { params: query },
    );
    return data;
  },

  create: async (
    organizationId: string,
    payload: CreateCalendarDto,
  ): Promise<CalendarResponseDto> => {
    const { data } = await apiClient.post<CalendarResponseDto>(
      `/organizations/${organizationId}/calendars`,
      payload,
    );
    return data;
  },

  findAll: async (
    organizationId: string,
    query?: CalendarQueryDto,
  ): Promise<PaginatedResponse<CalendarResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<CalendarResponseDto>>(
      `/organizations/${organizationId}/calendars`,
      { params: query },
    );
    return data;
  },

  findOne: async (organizationId: string, calendarId: string): Promise<CalendarResponseDto> => {
    const { data } = await apiClient.get<CalendarResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}`,
    );
    return data;
  },

  findBySlug: async (organizationId: string, slug: string): Promise<CalendarResponseDto> => {
    const { data } = await apiClient.get<CalendarResponseDto>(
      `/organizations/${organizationId}/calendars/by-slug/${slug}`,
    );
    return data;
  },

  update: async (
    organizationId: string,
    calendarId: string,
    payload: UpdateCalendarDto,
  ): Promise<CalendarResponseDto> => {
    const { data } = await apiClient.patch<CalendarResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}`,
      payload,
    );
    return data;
  },

  delete: async (organizationId: string, calendarId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/calendars/${calendarId}`);
  },

  listMembers: async (
    organizationId: string,
    calendarId: string,
    query?: CalendarMemberQueryDto,
  ): Promise<PaginatedResponse<CalendarMemberResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<CalendarMemberResponseDto>>(
      `/organizations/${organizationId}/calendars/${calendarId}/members`,
      { params: query },
    );
    return data;
  },

  addMember: async (
    organizationId: string,
    calendarId: string,
    payload: AddCalendarMemberDto,
  ): Promise<CalendarMemberResponseDto> => {
    const { data } = await apiClient.post<CalendarMemberResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/members`,
      payload,
    );
    return data;
  },

  updateMemberRole: async (
    organizationId: string,
    calendarId: string,
    memberId: string,
    payload: UpdateCalendarMemberDto,
  ): Promise<CalendarMemberResponseDto> => {
    const { data } = await apiClient.patch<CalendarMemberResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/members/${memberId}`,
      payload,
    );
    return data;
  },

  removeMember: async (
    organizationId: string,
    calendarId: string,
    memberId: string,
  ): Promise<void> => {
    await apiClient.delete(
      `/organizations/${organizationId}/calendars/${calendarId}/members/${memberId}`,
    );
  },

  leave: async (organizationId: string, calendarId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/calendars/${calendarId}/members/me`);
  },

  uploadAvatar: async (
    organizationId: string,
    calendarId: string,
    file: File,
  ): Promise<CalendarResponseDto> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<CalendarResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/avatar`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },

  deleteAvatar: async (
    organizationId: string,
    calendarId: string,
  ): Promise<CalendarResponseDto> => {
    const { data } = await apiClient.delete<CalendarResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/avatar`,
    );
    return data;
  },
};
