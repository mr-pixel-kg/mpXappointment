import { apiClient } from './index';
import type {
  PaginatedResponse,
  AuditStatsQueryDto,
  AuditStatsResponseDto,
  AuditLogsQueryDto,
  AuditLogResponseDto,
  AuditLogDetailResponseDto,
  AuditExportQueryDto,
  AuditEventTypesQueryDto,
  AuditEventTypesResponseDto,
} from '@/types';

export const auditApi = {
  getStats: async (query?: AuditStatsQueryDto): Promise<AuditStatsResponseDto> => {
    const { data } = await apiClient.get<AuditStatsResponseDto>('/audit/stats', {
      params: query,
    });
    return data;
  },

  findAll: async (query?: AuditLogsQueryDto): Promise<PaginatedResponse<AuditLogResponseDto>> => {
    const { data } = await apiClient.get<PaginatedResponse<AuditLogResponseDto>>('/audit/logs', {
      params: query,
    });
    return data;
  },

  findOne: async (auditLogId: string): Promise<AuditLogDetailResponseDto> => {
    const { data } = await apiClient.get<AuditLogDetailResponseDto>(`/audit/logs/${auditLogId}`);
    return data;
  },

  exportLogs: async (query?: AuditExportQueryDto): Promise<Blob> => {
    const { data } = await apiClient.get<Blob>('/audit/logs/export', {
      params: query,
      responseType: 'blob',
    });
    return data;
  },

  getEventTypes: async (query?: AuditEventTypesQueryDto): Promise<AuditEventTypesResponseDto> => {
    const { data } = await apiClient.get<AuditEventTypesResponseDto>('/audit/event-types', {
      params: query,
    });
    return data;
  },
};
