import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { bookingRegistryApi } from '@/api/booking-registry.api';
import { getApiErrorMessage } from '@/utils/error';
import type {
  BookingInstanceResponseDto,
  BookingInstanceQueryDto,
  BookingRegistryStatsDto,
  PaginationMeta,
  SortOrder,
} from '@/types';
import { BookingInstanceSortField } from '@/types';

export function useAdminBookingRegistry() {
  const { t } = useI18n();

  const instances = ref<BookingInstanceResponseDto[]>([]);
  const instancesMeta = ref<PaginationMeta | null>(null);
  const instancesQuery = ref<BookingInstanceQueryDto>({
    page: 1,
    limit: 10,
    sortBy: BookingInstanceSortField.REGISTERED_AT,
    sortOrder: 'desc' as SortOrder,
  });
  const instancesSearchInput = ref('');
  const instancesLoading = ref(false);

  const stats = ref<BookingRegistryStatsDto | null>(null);
  const statsLoading = ref(false);

  const decommissionLoading = ref(false);

  const debouncedSearch = useDebounceFn((value: string) => {
    instancesQuery.value = { ...instancesQuery.value, search: value || undefined, page: 1 };
    void fetchInstances();
  }, 300);

  watch(instancesSearchInput, (value) => {
    debouncedSearch(value);
  });

  async function fetchInstances() {
    instancesLoading.value = true;
    try {
      const response = await bookingRegistryApi.findAll(instancesQuery.value);
      instances.value = response.items;
      instancesMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      instancesLoading.value = false;
    }
  }

  async function fetchStats() {
    statsLoading.value = true;
    try {
      stats.value = await bookingRegistryApi.getStats();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      statsLoading.value = false;
    }
  }

  async function handleDecommission(id: string): Promise<boolean> {
    decommissionLoading.value = true;
    try {
      await bookingRegistryApi.decommission(id);
      toast.success(t('admin.bookingRegistry.actions.decommissionSuccess'));
      await fetchInstances();
      await fetchStats();
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('errors.generic')));
      return false;
    } finally {
      decommissionLoading.value = false;
    }
  }

  function setPage(page: number) {
    instancesQuery.value = { ...instancesQuery.value, page };
    void fetchInstances();
  }

  function setPageSize(limit: number) {
    instancesQuery.value = { ...instancesQuery.value, limit, page: 1 };
    void fetchInstances();
  }

  function setFilter(filters: Partial<BookingInstanceQueryDto>) {
    instancesQuery.value = { ...instancesQuery.value, ...filters, page: 1 };
    void fetchInstances();
  }

  function setSort(sortBy: BookingInstanceQueryDto['sortBy'], sortOrder?: SortOrder) {
    if (instancesQuery.value.sortBy === sortBy && !sortOrder) {
      instancesQuery.value.sortOrder = instancesQuery.value.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      instancesQuery.value.sortBy = sortBy;
      instancesQuery.value.sortOrder = sortOrder ?? 'desc';
    }
    instancesQuery.value.page = 1;
    void fetchInstances();
  }

  return {
    instances,
    instancesMeta,
    instancesQuery,
    instancesSearchInput,
    instancesLoading,
    stats,
    statsLoading,
    decommissionLoading,
    fetchInstances,
    fetchStats,
    handleDecommission,
    setPage,
    setPageSize,
    setFilter,
    setSort,
  };
}
