import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { formsApi } from '@/api/forms.api';
import { getApiErrorMessage } from '@/utils/error';
import type { AdminFormResponseDto, AdminFormQueryDto, PaginationMeta, SortOrder } from '@/types';
import { AdminFormSortField } from '@/types';

export function useAdminForms() {
  const { t } = useI18n();

  const forms = ref<AdminFormResponseDto[]>([]);
  const formsMeta = ref<PaginationMeta | null>(null);
  const formsQuery = ref<AdminFormQueryDto>({
    page: 1,
    limit: 10,
    sortBy: AdminFormSortField.CREATED_AT,
    sortOrder: 'desc' as SortOrder,
  });
  const formsSearchInput = ref('');
  const formsLoading = ref(false);

  const debouncedFormsSearch = useDebounceFn((value: string) => {
    formsQuery.value = { ...formsQuery.value, search: value || undefined, page: 1 };
    void fetchForms();
  }, 300);

  watch(formsSearchInput, (value) => {
    debouncedFormsSearch(value);
  });

  async function fetchForms() {
    formsLoading.value = true;
    try {
      const response = await formsApi.findAllAdmin(formsQuery.value);
      forms.value = response.items;
      formsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      formsLoading.value = false;
    }
  }

  function setFormsPage(page: number) {
    formsQuery.value = { ...formsQuery.value, page };
    void fetchForms();
  }

  function setFormsPageSize(limit: number) {
    formsQuery.value = { ...formsQuery.value, limit, page: 1 };
    void fetchForms();
  }

  function setFormsFilter(filters: Partial<AdminFormQueryDto>) {
    formsQuery.value = { ...formsQuery.value, ...filters, page: 1 };
    void fetchForms();
  }

  function setFormsSort(sortBy: AdminFormQueryDto['sortBy'], sortOrder?: SortOrder) {
    if (formsQuery.value.sortBy === sortBy && !sortOrder) {
      formsQuery.value.sortOrder = formsQuery.value.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      formsQuery.value.sortBy = sortBy;
      formsQuery.value.sortOrder = sortOrder ?? 'desc';
    }
    formsQuery.value.page = 1;
    void fetchForms();
  }

  return {
    forms,
    formsMeta,
    formsQuery,
    formsSearchInput,
    formsLoading,
    fetchForms,
    setFormsPage,
    setFormsPageSize,
    setFormsFilter,
    setFormsSort,
  };
}
