import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { useDebounceFn } from '@vueuse/core';
import { formsApi } from '@/api/forms.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import { getApiErrorMessage } from '@/utils/error';
import type { FormResponseDto, CreateFormDto, FormQueryDto, PaginationMeta } from '@/types';

export function useForms() {
  const { t } = useI18n();

  const organizationStore = useOrganizationStore();
  const { currentOrganizationId } = storeToRefs(organizationStore);
  const uiStore = useUiPreferencesStore();

  const forms = ref<FormResponseDto[]>([]);
  const formsMeta = ref<PaginationMeta | null>(null);
  const formsQuery = ref<FormQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:forms', 12),
    search: uiStore.get<string>('search:forms', ''),
  });
  const formsSearchInput = ref(uiStore.get<string>('search:forms', ''));

  const formsLoading = ref(false);
  const createLoading = ref(false);

  const debouncedFormsSearch = useDebounceFn((value: string) => {
    formsQuery.value = {
      ...formsQuery.value,
      search: value,
      page: 1,
    };
    void fetchForms();
  }, 300);

  watch(formsSearchInput, (value) => {
    uiStore.set('search:forms', value);
    debouncedFormsSearch(value);
  });

  watch(currentOrganizationId, (newOrgId, oldOrgId) => {
    if (newOrgId && newOrgId !== oldOrgId) {
      forms.value = [];
      formsMeta.value = null;
      formsQuery.value = { page: 1, limit: uiStore.get<number>('pageSize:forms', 12), search: '' };
      formsSearchInput.value = '';
      void fetchForms();
    }
  });

  function setFormsPage(page: number) {
    formsQuery.value = { ...formsQuery.value, page };
    void fetchForms();
  }

  function setFormsPageSize(limit: number) {
    uiStore.set('pageSize:forms', limit);
    formsQuery.value = { ...formsQuery.value, limit, page: 1 };
    void fetchForms();
  }

  function setFormsFilter(filters: Partial<FormQueryDto>) {
    formsQuery.value = { ...formsQuery.value, ...filters, page: 1 };
    void fetchForms();
  }

  async function fetchForms() {
    if (!currentOrganizationId.value) return;

    formsLoading.value = true;
    try {
      const response = await formsApi.findAll(currentOrganizationId.value, formsQuery.value);
      forms.value = response.items;
      formsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.messages.loadError')));
    } finally {
      formsLoading.value = false;
    }
  }

  async function handleCreateForm(data: CreateFormDto): Promise<FormResponseDto | null> {
    if (!currentOrganizationId.value) return null;

    createLoading.value = true;
    try {
      const form = await formsApi.create(currentOrganizationId.value, data);
      toast.success(t('forms.messages.created'));
      await fetchForms();
      return form;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.messages.createError')));
      return null;
    } finally {
      createLoading.value = false;
    }
  }

  return {
    currentOrganizationId,

    forms,
    formsMeta,
    formsQuery,
    formsSearchInput,

    formsLoading,
    createLoading,

    fetchForms,
    setFormsPage,
    setFormsPageSize,
    setFormsFilter,
    handleCreateForm,
  };
}
