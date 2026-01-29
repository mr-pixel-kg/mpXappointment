import { apiClient } from './index';
import type {
  AppointmentStats,
  StatusStats,
  ClientStats,
  AnalyticsStats,
  AnalyticsPeriod,
  QuotasStats,
  UpcomingStats,
  ActivityStats,
} from '@/types/stats.types';

export const statsApi = {
  getAppointmentStats: async (organizationId: string): Promise<AppointmentStats> => {
    const response = await apiClient.get<AppointmentStats>(
      `/organizations/${organizationId}/stats/appointments`,
    );
    return response.data;
  },

  getStatusStats: async (organizationId: string): Promise<StatusStats> => {
    const response = await apiClient.get<StatusStats>(
      `/organizations/${organizationId}/stats/status`,
    );
    return response.data;
  },

  getClientStats: async (organizationId: string): Promise<ClientStats> => {
    const response = await apiClient.get<ClientStats>(
      `/organizations/${organizationId}/stats/clients`,
    );
    return response.data;
  },

  getAnalyticsStats: async (
    organizationId: string,
    period: AnalyticsPeriod = 'month',
  ): Promise<AnalyticsStats> => {
    const response = await apiClient.get<AnalyticsStats>(
      `/organizations/${organizationId}/stats/analytics`,
      { params: { period } },
    );
    return response.data;
  },

  getQuotasStats: async (organizationId: string): Promise<QuotasStats> => {
    const response = await apiClient.get<QuotasStats>(
      `/organizations/${organizationId}/stats/quotas`,
    );
    return response.data;
  },

  getUpcomingStats: async (organizationId: string, limit = 5): Promise<UpcomingStats> => {
    const response = await apiClient.get<UpcomingStats>(
      `/organizations/${organizationId}/stats/upcoming`,
      { params: { limit } },
    );
    return response.data;
  },

  getActivityStats: async (organizationId: string, limit = 5): Promise<ActivityStats> => {
    const response = await apiClient.get<ActivityStats>(
      `/organizations/${organizationId}/stats/activity`,
      { params: { limit } },
    );
    return response.data;
  },
};
