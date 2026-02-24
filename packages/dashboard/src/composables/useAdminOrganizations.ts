import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { organizationsApi } from '@/api/organizations.api';
import { getApiErrorMessage } from '@/utils/error';
import type {
  AdminOrganizationResponseDto,
  AdminOrganizationQueryDto,
  PaginationMeta,
} from '@/types';
import { AdminOrganizationSortField } from '@/types';

export function useAdminOrganizations() {
  const { t } = useI18n();

  const organizations = ref<AdminOrganizationResponseDto[]>([]);
  const organizationsMeta = ref<PaginationMeta | null>(null);
  const organizationsQuery = ref<AdminOrganizationQueryDto>({
    page: 1,
    limit: 10,
    sortBy: AdminOrganizationSortField.CREATED_AT,
    sortOrder: 'desc',
  });
  const organizationsSearchInput = ref('');
  const organizationsLoading = ref(false);

  const debouncedOrganizationsSearch = useDebounceFn((value: string) => {
    organizationsQuery.value = {
      ...organizationsQuery.value,
      search: value || undefined,
      page: 1,
    };
    void fetchOrganizations();
  }, 300);

  watch(organizationsSearchInput, (value) => {
    debouncedOrganizationsSearch(value);
  });

  function setOrganizationsPage(page: number) {
    organizationsQuery.value = { ...organizationsQuery.value, page };
    void fetchOrganizations();
  }

  function setOrganizationsPageSize(limit: number) {
    organizationsQuery.value = { ...organizationsQuery.value, limit, page: 1 };
    void fetchOrganizations();
  }

  function setOrganizationsFilter(filters: Partial<AdminOrganizationQueryDto>) {
    organizationsQuery.value = { ...organizationsQuery.value, ...filters, page: 1 };
    void fetchOrganizations();
  }

  function setOrganizationsSort(
    sortBy: AdminOrganizationQueryDto['sortBy'],
    sortOrder?: 'asc' | 'desc',
  ) {
    if (organizationsQuery.value.sortBy === sortBy && !sortOrder) {
      organizationsQuery.value.sortOrder =
        organizationsQuery.value.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      organizationsQuery.value.sortBy = sortBy;
      organizationsQuery.value.sortOrder = sortOrder ?? 'desc';
    }
    organizationsQuery.value.page = 1;
    void fetchOrganizations();
  }

  function clearOrganizationsDateRange() {
    organizationsQuery.value = {
      ...organizationsQuery.value,
      createdFrom: undefined,
      createdTo: undefined,
      page: 1,
    };
    void fetchOrganizations();
  }

  async function fetchOrganizations() {
    organizationsLoading.value = true;
    try {
      const response = await organizationsApi.findAll(organizationsQuery.value);
      organizations.value = response.items;
      organizationsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      organizationsLoading.value = false;
    }
  }

  return {
    organizations,
    organizationsMeta,
    organizationsQuery,
    organizationsSearchInput,
    organizationsLoading,
    fetchOrganizations,
    setOrganizationsPage,
    setOrganizationsPageSize,
    setOrganizationsFilter,
    setOrganizationsSort,
    clearOrganizationsDateRange,
  };
}
