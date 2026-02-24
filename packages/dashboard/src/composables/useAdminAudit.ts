import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { auditApi } from '@/api/audit.api';
import { getApiErrorMessage } from '@/utils/error';
import type {
  AuditLogResponseDto,
  AuditLogsQueryDto,
  PaginationMeta,
  EventTypeDto,
  AuditExportQueryDto,
} from '@/types';
import { AuditLogSortField, type AuditExportFormat } from '@/types';

export function useAdminAudit(initialQuery?: Partial<AuditLogsQueryDto>) {
  const { t } = useI18n();

  const auditLogs = ref<AuditLogResponseDto[]>([]);
  const auditLogsMeta = ref<PaginationMeta | null>(null);
  const auditLogsQuery = ref<AuditLogsQueryDto>({
    page: 1,
    limit: 20,
    sortBy: AuditLogSortField.CREATED_AT,
    sortOrder: 'desc',
    ...initialQuery,
  });
  const auditLogsSearchInput = ref('');
  const auditLogsLoading = ref(false);
  const eventTypes = ref<EventTypeDto[]>([]);
  const isExporting = ref(false);

  const debouncedAuditLogsSearch = useDebounceFn((value: string) => {
    auditLogsQuery.value = {
      ...auditLogsQuery.value,
      resourceId: value || undefined,
      page: 1,
    };
    void fetchAuditLogs();
  }, 300);

  watch(auditLogsSearchInput, (value) => {
    debouncedAuditLogsSearch(value);
  });

  function setAuditLogsPage(page: number) {
    auditLogsQuery.value = { ...auditLogsQuery.value, page };
    void fetchAuditLogs();
  }

  function setAuditLogsPageSize(limit: number) {
    auditLogsQuery.value = { ...auditLogsQuery.value, limit, page: 1 };
    void fetchAuditLogs();
  }

  function setAuditLogsFilter(filters: Partial<AuditLogsQueryDto>) {
    auditLogsQuery.value = { ...auditLogsQuery.value, ...filters, page: 1 };
    void fetchAuditLogs();
  }

  function setAuditLogsSort(sortBy: AuditLogsQueryDto['sortBy'], sortOrder?: 'asc' | 'desc') {
    if (auditLogsQuery.value.sortBy === sortBy && !sortOrder) {
      auditLogsQuery.value.sortOrder = auditLogsQuery.value.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      auditLogsQuery.value.sortBy = sortBy;
      auditLogsQuery.value.sortOrder = sortOrder ?? 'desc';
    }
    auditLogsQuery.value.page = 1;
    void fetchAuditLogs();
  }

  function clearAuditLogsDateRange() {
    auditLogsQuery.value = {
      ...auditLogsQuery.value,
      from: undefined,
      to: undefined,
      page: 1,
    };
    void fetchAuditLogs();
  }

  async function fetchAuditLogs() {
    auditLogsLoading.value = true;
    try {
      const response = await auditApi.findAll(auditLogsQuery.value);
      auditLogs.value = response.items;
      auditLogsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      auditLogsLoading.value = false;
    }
    void fetchEventTypes();
  }

  async function fetchEventTypes() {
    try {
      const {
        eventTypes: _eventTypes,
        sortBy: _sortBy,
        sortOrder: _sortOrder,
        page: _page,
        limit: _limit,
        ...filters
      } = auditLogsQuery.value;
      const response = await auditApi.getEventTypes(filters);
      eventTypes.value = response.eventTypes;
    } catch (error) {
      console.error('Failed to load event types', error);
    }
  }

  async function exportAuditLogs(format: 'csv' | 'json') {
    isExporting.value = true;
    try {
      const exportQuery: AuditExportQueryDto = {
        ...auditLogsQuery.value,
        format: format as typeof AuditExportFormat.CSV | typeof AuditExportFormat.JSON,
      };

      const blob = await auditApi.exportLogs(exportQuery);

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-logs-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success(t('admin.audit.exportSuccess'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('admin.audit.exportError')));
    } finally {
      isExporting.value = false;
    }
  }

  return {
    auditLogs,
    auditLogsMeta,
    auditLogsQuery,
    auditLogsSearchInput,
    auditLogsLoading,
    eventTypes,
    isExporting,
    fetchAuditLogs,
    fetchEventTypes,
    setAuditLogsPage,
    setAuditLogsPageSize,
    setAuditLogsFilter,
    setAuditLogsSort,
    clearAuditLogsDateRange,
    exportAuditLogs,
  };
}
