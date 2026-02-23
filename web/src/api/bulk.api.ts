import { apiClient } from './index';
import type { BulkImportResponse, BulkResourceType, BulkExportOptions } from '@/types';

export interface BulkImportOptions {
  resourceType?: BulkResourceType;
  invitations?: boolean;
  calendars?: boolean;
  forms?: boolean;
  calendarForms?: boolean;
  members?: boolean;
  validate?: boolean;
  upsert?: boolean;
}

export const bulkApi = {
  import: async (
    organizationId: string,
    file: File,
    options?: BulkImportOptions,
  ): Promise<BulkImportResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await apiClient.post<BulkImportResponse>(
      `/organizations/${organizationId}/bulk/import`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        params: options,
      },
    );
    return data;
  },

  exportOrganization: async (
    organizationId: string,
    options: BulkExportOptions,
  ): Promise<{ blob: Blob; filename: string }> => {
    const response = await apiClient.get(`/organizations/${organizationId}/export`, {
      params: options,
      responseType: 'blob',
    });
    const disposition = response.headers['content-disposition'] as string | undefined;
    const match = disposition?.match(/filename="?([^";\n]+)"?/);
    const fallbackExt = response.data.type?.includes('zip') ? 'zip' : 'csv';
    const filename = match?.[1] || `organization-export.${fallbackExt}`;
    return { blob: response.data, filename };
  },

  downloadTemplate: async (
    organizationId: string,
    resourceType: BulkResourceType,
  ): Promise<{ blob: Blob; filename: string }> => {
    const response = await apiClient.get(
      `/organizations/${organizationId}/bulk/templates/${resourceType}`,
      { responseType: 'blob' },
    );
    const disposition = response.headers['content-disposition'] as string | undefined;
    const match = disposition?.match(/filename="?([^";\n]+)"?/);
    const filename = match?.[1] || `mpxappointment_${resourceType}_template.csv`;
    return { blob: response.data, filename };
  },
};
