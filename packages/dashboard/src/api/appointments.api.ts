import { apiClient } from './index';
import type {
  AppointmentResponseDto,
  AppointmentQueryDto,
  CancelAppointmentDto,
  PaginatedResponse,
} from '@/types';

export const appointmentsApi = {
  findAll: async (
    organizationId: string,
    calendarId: string,
    query?: AppointmentQueryDto,
  ): Promise<PaginatedResponse<AppointmentResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<AppointmentResponseDto>>(
      `/organizations/${organizationId}/calendars/${calendarId}/appointments`,
      { params: query },
    );
    return data;
  },

  findOne: async (
    organizationId: string,
    calendarId: string,
    appointmentId: string,
  ): Promise<AppointmentResponseDto> => {
    const { data } = await apiClient.get<AppointmentResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/appointments/${appointmentId}`,
    );
    return data;
  },

  confirm: async (
    organizationId: string,
    calendarId: string,
    appointmentId: string,
  ): Promise<AppointmentResponseDto> => {
    const { data } = await apiClient.post<AppointmentResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/appointments/${appointmentId}/confirm`,
    );
    return data;
  },

  cancel: async (
    organizationId: string,
    calendarId: string,
    appointmentId: string,
    payload?: CancelAppointmentDto,
  ): Promise<AppointmentResponseDto> => {
    const { data } = await apiClient.post<AppointmentResponseDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/appointments/${appointmentId}/cancel`,
      payload,
    );
    return data;
  },
};
