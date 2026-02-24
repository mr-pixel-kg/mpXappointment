import { apiClient } from './index';
import type {
  AvailabilitySchedule,
  AvailabilityOverride,
  CreateScheduleDto,
  BulkSetSchedulesDto,
  CreateOverrideDto,
  UpdateOverrideDto,
  GetOverridesQueryDto,
} from '@/types';

const basePath = (organizationId: string, calendarId: string) =>
  `/organizations/${organizationId}/calendars/${calendarId}/availability`;

export const calendarAvailabilityApi = {
  getSchedules: async (
    organizationId: string,
    calendarId: string,
  ): Promise<AvailabilitySchedule[]> => {
    const { data } = await apiClient.get<AvailabilitySchedule[]>(
      `${basePath(organizationId, calendarId)}/schedules`,
    );
    return data;
  },

  createSchedule: async (
    organizationId: string,
    calendarId: string,
    payload: CreateScheduleDto,
  ): Promise<AvailabilitySchedule> => {
    const { data } = await apiClient.post<AvailabilitySchedule>(
      `${basePath(organizationId, calendarId)}/schedules`,
      payload,
    );
    return data;
  },

  bulkSetSchedules: async (
    organizationId: string,
    calendarId: string,
    payload: BulkSetSchedulesDto,
  ): Promise<AvailabilitySchedule[]> => {
    const { data } = await apiClient.put<AvailabilitySchedule[]>(
      `${basePath(organizationId, calendarId)}/schedules/bulk`,
      payload,
    );
    return data;
  },

  deleteSchedule: async (
    organizationId: string,
    calendarId: string,
    scheduleId: string,
  ): Promise<void> => {
    await apiClient.delete(`${basePath(organizationId, calendarId)}/schedules/${scheduleId}`);
  },

  getOverrides: async (
    organizationId: string,
    calendarId: string,
    query?: GetOverridesQueryDto,
  ): Promise<AvailabilityOverride[]> => {
    const params = new URLSearchParams();
    if (query?.startDate) params.append('startDate', query.startDate);
    if (query?.endDate) params.append('endDate', query.endDate);

    const queryString = params.toString();
    const url = `${basePath(organizationId, calendarId)}/overrides${queryString ? `?${queryString}` : ''}`;

    const { data } = await apiClient.get<AvailabilityOverride[]>(url);
    return data;
  },

  createOverride: async (
    organizationId: string,
    calendarId: string,
    payload: CreateOverrideDto,
  ): Promise<AvailabilityOverride> => {
    const { data } = await apiClient.post<AvailabilityOverride>(
      `${basePath(organizationId, calendarId)}/overrides`,
      payload,
    );
    return data;
  },

  updateOverride: async (
    organizationId: string,
    calendarId: string,
    overrideId: string,
    payload: UpdateOverrideDto,
  ): Promise<AvailabilityOverride> => {
    const { data } = await apiClient.patch<AvailabilityOverride>(
      `${basePath(organizationId, calendarId)}/overrides/${overrideId}`,
      payload,
    );
    return data;
  },

  deleteOverride: async (
    organizationId: string,
    calendarId: string,
    overrideId: string,
  ): Promise<void> => {
    await apiClient.delete(`${basePath(organizationId, calendarId)}/overrides/${overrideId}`);
  },
};
