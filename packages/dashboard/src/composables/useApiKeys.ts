import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { useClipboard, useDebounceFn } from '@vueuse/core';
import { apiKeysApi } from '@/api/api-keys.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import { getApiErrorMessage } from '@/utils/error';
import type {
  ApiKeyCreatedResponseDto,
  ApiKeyQueryDto,
  ApiKeyResponseDto,
  CreateApiKeyDto,
  PaginationMeta,
} from '@/types';

export function useApiKeys() {
  const { t } = useI18n();

  const organizationStore = useOrganizationStore();
  const uiStore = useUiPreferencesStore();

  const { currentOrganizationId } = storeToRefs(organizationStore);

  const apiKeys = ref<ApiKeyResponseDto[]>([]);
  const apiKeysMeta = ref<PaginationMeta | null>(null);
  const apiKeysQuery = ref<ApiKeyQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:org-api-keys', 10),
    search: uiStore.get<string>('search:org-api-keys', ''),
  });
  const apiKeysSearchInput = ref(uiStore.get<string>('search:org-api-keys', ''));
  const apiKeysLoading = ref(false);

  async function fetchApiKeys() {
    if (!currentOrganizationId.value) return;

    apiKeysLoading.value = true;
    try {
      const response = await apiKeysApi.findAll(currentOrganizationId.value, apiKeysQuery.value);
      apiKeys.value = response.items;
      apiKeysMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.apiKeysLoadError')));
    } finally {
      apiKeysLoading.value = false;
    }
  }

  const debouncedApiKeysSearch = useDebounceFn((value: string) => {
    apiKeysQuery.value = { ...apiKeysQuery.value, search: value, page: 1 };
    void fetchApiKeys();
  }, 300);

  watch(apiKeysSearchInput, (value) => {
    uiStore.set('search:org-api-keys', value);
    void debouncedApiKeysSearch(value);
  });

  function setApiKeysPage(page: number) {
    apiKeysQuery.value = { ...apiKeysQuery.value, page };
    void fetchApiKeys();
  }

  function setApiKeysPageSize(limit: number) {
    uiStore.set('pageSize:org-api-keys', limit);
    apiKeysQuery.value = { ...apiKeysQuery.value, limit, page: 1 };
    void fetchApiKeys();
  }

  async function handleCreateApiKey(
    dto: CreateApiKeyDto,
  ): Promise<ApiKeyCreatedResponseDto | null> {
    if (!currentOrganizationId.value) return null;

    apiKeysLoading.value = true;
    try {
      const created = await apiKeysApi.create(currentOrganizationId.value, dto);
      await fetchApiKeys();
      toast.success(t('organizations.settings.messages.apiKeyCreated'));
      return created;
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.apiKeyCreateError')),
      );
      return null;
    } finally {
      apiKeysLoading.value = false;
    }
  }

  async function handleRevokeApiKey(keyId: string) {
    if (!currentOrganizationId.value) return;

    apiKeysLoading.value = true;
    try {
      await apiKeysApi.revoke(currentOrganizationId.value, keyId);
      await fetchApiKeys();
      toast.success(t('organizations.settings.messages.apiKeyRevoked'));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.apiKeyRevokeError')),
      );
    } finally {
      apiKeysLoading.value = false;
    }
  }

  async function handleDeleteApiKey(keyId: string) {
    if (!currentOrganizationId.value) return;

    apiKeysLoading.value = true;
    try {
      await apiKeysApi.remove(currentOrganizationId.value, keyId);
      await fetchApiKeys();
      toast.success(t('organizations.settings.messages.apiKeyDeleted'));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.apiKeyDeleteError')),
      );
    } finally {
      apiKeysLoading.value = false;
    }
  }

  const { copy } = useClipboard();

  async function handleCopyApiKey(value: string) {
    try {
      await copy(value);
      toast.success(t('organizations.settings.messages.apiKeyCopied'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.apiKeyCopyError')));
    }
  }

  return {
    apiKeys,
    apiKeysMeta,
    apiKeysSearchInput,
    apiKeysLoading,
    fetchApiKeys,
    setApiKeysPage,
    setApiKeysPageSize,
    handleCreateApiKey,
    handleRevokeApiKey,
    handleDeleteApiKey,
    handleCopyApiKey,
  };
}
