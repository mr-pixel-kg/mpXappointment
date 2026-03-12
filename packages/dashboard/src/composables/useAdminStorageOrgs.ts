import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { storageApi } from '@/api/storage.api';
import { getApiErrorMessage } from '@/utils/error';
import type { StorageByOrganizationItem, StorageByOrgQueryDto, PaginationMeta } from '@/types';
import { StorageByOrgSortField } from '@/types';

export function useAdminStorageOrgs() {
  const { t } = useI18n();

  const storageOrgs = ref<StorageByOrganizationItem[]>([]);
  const storageOrgsMeta = ref<PaginationMeta | null>(null);
  const storageOrgsQuery = ref<StorageByOrgQueryDto>({
    page: 1,
    limit: 10,
    sortBy: StorageByOrgSortField.TOTAL_SIZE,
    sortOrder: 'desc',
  });
  const storageOrgsSearchInput = ref('');
  const storageOrgsLoading = ref(false);

  const debouncedSearch = useDebounceFn((value: string) => {
    storageOrgsQuery.value = {
      ...storageOrgsQuery.value,
      search: value || undefined,
      page: 1,
    };
    void fetchStorageOrgs();
  }, 300);

  watch(storageOrgsSearchInput, (value) => {
    debouncedSearch(value);
  });

  function setPage(page: number) {
    storageOrgsQuery.value = { ...storageOrgsQuery.value, page };
    void fetchStorageOrgs();
  }

  function setPageSize(limit: number) {
    storageOrgsQuery.value = { ...storageOrgsQuery.value, limit, page: 1 };
    void fetchStorageOrgs();
  }

  function setSort(sortBy: StorageByOrgQueryDto['sortBy'], sortOrder?: 'asc' | 'desc') {
    if (storageOrgsQuery.value.sortBy === sortBy && !sortOrder) {
      storageOrgsQuery.value.sortOrder =
        storageOrgsQuery.value.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      storageOrgsQuery.value.sortBy = sortBy;
      storageOrgsQuery.value.sortOrder = sortOrder ?? 'desc';
    }
    storageOrgsQuery.value.page = 1;
    void fetchStorageOrgs();
  }

  async function fetchStorageOrgs() {
    storageOrgsLoading.value = true;
    try {
      const response = await storageApi.getOrganizations(storageOrgsQuery.value);
      storageOrgs.value = response.items;
      storageOrgsMeta.value = response.meta;
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      storageOrgsLoading.value = false;
    }
  }

  return {
    storageOrgs,
    storageOrgsMeta,
    storageOrgsQuery,
    storageOrgsSearchInput,
    storageOrgsLoading,
    fetchStorageOrgs,
    setPage,
    setPageSize,
    setSort,
  };
}
