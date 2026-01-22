import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { usersApi } from '@/api/users.api';
import { getApiErrorMessage } from '@/utils/error';
import type { AdminUserResponseDto, AdminUserQueryDto, PaginationMeta } from '@/types';
import { AdminUserSortField } from '@/types';

export function useAdminUsers() {
  const { t } = useI18n();

  const users = ref<AdminUserResponseDto[]>([]);
  const usersMeta = ref<PaginationMeta | null>(null);
  const usersQuery = ref<AdminUserQueryDto>({
    page: 1,
    limit: 10,
    sortBy: AdminUserSortField.CREATED_AT,
    sortOrder: 'desc',
  });
  const usersSearchInput = ref('');
  const usersLoading = ref(false);

  const debouncedUsersSearch = useDebounceFn((value: string) => {
    usersQuery.value = { ...usersQuery.value, search: value || undefined, page: 1 };
    void fetchUsers();
  }, 300);

  watch(usersSearchInput, (value) => {
    debouncedUsersSearch(value);
  });

  function setUsersPage(page: number) {
    usersQuery.value = { ...usersQuery.value, page };
    void fetchUsers();
  }

  function setUsersPageSize(limit: number) {
    usersQuery.value = { ...usersQuery.value, limit, page: 1 };
    void fetchUsers();
  }

  function setUsersFilter(filters: Partial<AdminUserQueryDto>) {
    usersQuery.value = { ...usersQuery.value, ...filters, page: 1 };
    void fetchUsers();
  }

  function setUsersSort(sortBy: AdminUserQueryDto['sortBy'], sortOrder?: 'asc' | 'desc') {
    if (usersQuery.value.sortBy === sortBy && !sortOrder) {
      usersQuery.value.sortOrder = usersQuery.value.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      usersQuery.value.sortBy = sortBy;
      usersQuery.value.sortOrder = sortOrder ?? 'desc';
    }
    usersQuery.value.page = 1;
    void fetchUsers();
  }

  function clearUsersDateRange() {
    usersQuery.value = {
      ...usersQuery.value,
      createdFrom: undefined,
      createdTo: undefined,
      page: 1,
    };
    void fetchUsers();
  }

  async function fetchUsers() {
    usersLoading.value = true;
    try {
      const response = await usersApi.findAll(usersQuery.value);
      users.value = response.items;
      usersMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      usersLoading.value = false;
    }
  }

  return {
    users,
    usersMeta,
    usersQuery,
    usersSearchInput,
    usersLoading,
    fetchUsers,
    setUsersPage,
    setUsersPageSize,
    setUsersFilter,
    setUsersSort,
    clearUsersDateRange,
  };
}
