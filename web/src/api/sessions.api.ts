import { apiClient } from './index';
import type { Session, SessionQueryDto, PaginatedResponse } from '@/types';

export const sessionsApi = {
  getSessions: async (query?: SessionQueryDto): Promise<PaginatedResponse<Session>> => {
    const response = await apiClient.get<PaginatedResponse<Session>>('/sessions', {
      params: query,
    });
    return response.data;
  },

  revokeSession: async (sessionId: string): Promise<void> => {
    await apiClient.delete(`/sessions/${sessionId}`);
  },

  revokeAllOtherSessions: async (): Promise<void> => {
    await apiClient.delete('/sessions/others');
  },
};
