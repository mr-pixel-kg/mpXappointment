import { apiClient } from './index';
import type {
  AvailabilitySchedule,
  CreateAvailabilitySchedule,
  UpdateAvailabilitySchedule,
  BulkSetAvailabilitySchedules,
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
    payload: CreateAvailabilitySchedule,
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
    payload: BulkSetAvailabilitySchedules,
  ): Promise<AvailabilitySchedule[]> => {
    const { data } = await apiClient.put<AvailabilitySchedule[]>(
      `${basePath(organizationId, calendarId)}/schedules/bulk`,
      payload,
    );
    return data;
  },

  updateSchedule: async (
    organizationId: string,
    calendarId: string,
    scheduleId: string,
    payload: UpdateAvailabilitySchedule,
  ): Promise<AvailabilitySchedule> => {
    const { data } = await apiClient.patch<AvailabilitySchedule>(
      `${basePath(organizationId, calendarId)}/schedules/${scheduleId}`,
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
};
