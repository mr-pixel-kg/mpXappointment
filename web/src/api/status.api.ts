import { apiClient } from './index';
import type {
  StatusSummary,
  Monitor,
  Incident,
  Maintenance,
  Heartbeat,
} from '@/types/status.types';

export const statusApi = {
  getStatusSummary: async (): Promise<StatusSummary> => {
    const response = await apiClient.get<StatusSummary>('/status');
    return response.data;
  },

  getMonitors: async (): Promise<Monitor[]> => {
    const response = await apiClient.get<Monitor[]>('/status/monitors');
    return response.data;
  },

  getMonitor: async (id: string): Promise<Monitor> => {
    const response = await apiClient.get<Monitor>(`/status/monitors/${id}`);
    return response.data;
  },

  getIncidents: async (): Promise<Incident[]> => {
    const response = await apiClient.get<Incident[]>('/status/incidents');
    return response.data;
  },

  getMaintenances: async (): Promise<Maintenance[]> => {
    const response = await apiClient.get<Maintenance[]>('/status/maintenances');
    return response.data;
  },

  getHeartbeats: async (monitorId?: string): Promise<Heartbeat[]> => {
    const response = await apiClient.get<Heartbeat[]>('/status/heartbeat', {
      params: monitorId ? { monitorId } : undefined,
    });
    return response.data;
  },
};
