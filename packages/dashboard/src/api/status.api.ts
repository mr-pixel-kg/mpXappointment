import { apiClient } from './index';
import type {
  StatusOverview,
  Monitor,
  Incident,
  Maintenance,
  Heartbeat,
} from '@/types/status.types';

export const statusApi = {
  getStatusOverview: async (signal?: AbortSignal): Promise<StatusOverview | { enabled: false }> => {
    const response = await apiClient.get<StatusOverview | { enabled: false }>('/status', {
      signal,
    });
    return response.data;
  },

  getMonitors: async (signal?: AbortSignal): Promise<Monitor[]> => {
    const response = await apiClient.get<Monitor[]>('/status/monitors', { signal });
    return response.data;
  },

  getMonitor: async (id: string, signal?: AbortSignal): Promise<Monitor> => {
    const response = await apiClient.get<Monitor>(`/status/monitors/${id}`, { signal });
    return response.data;
  },

  getIncidents: async (signal?: AbortSignal): Promise<Incident[]> => {
    const response = await apiClient.get<Incident[]>('/status/incidents', { signal });
    return response.data;
  },

  getMaintenances: async (signal?: AbortSignal): Promise<Maintenance[]> => {
    const response = await apiClient.get<Maintenance[]>('/status/maintenances', { signal });
    return response.data;
  },

  getHeartbeats: async (monitorId?: string, signal?: AbortSignal): Promise<Heartbeat[]> => {
    const response = await apiClient.get<Heartbeat[]>('/status/heartbeat', {
      params: monitorId ? { monitorId } : undefined,
      signal,
    });
    return response.data;
  },
};
