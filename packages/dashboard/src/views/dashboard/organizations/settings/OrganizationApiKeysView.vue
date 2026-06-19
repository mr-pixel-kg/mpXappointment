<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiKeysManager, CreateApiKeyDialog } from '@/components/organizations';
import { useApiKeys } from '@/composables/useApiKeys';
import { usePermissions } from '@/composables/usePermissions';
import { useOrganizationStore } from '@/stores/organization.store';
import type { ApiKeyCreatedResponseDto, CreateApiKeyDto } from '@/types';

const { t } = useI18n();
const {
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
} = useApiKeys();
const { canManageApiKeys } = usePermissions();

const organizationStore = useOrganizationStore();
const { currentOrganization } = storeToRefs(organizationStore);

const apiKeysEnabled = computed(() => currentOrganization.value?.apiKeysEnabled ?? false);

const showCreateDialog = ref(false);
const createdKey = ref<ApiKeyCreatedResponseDto | null>(null);

onMounted(() => {
  if (apiKeysEnabled.value) {
    fetchApiKeys();
  }
});

async function onCreateApiKey(data: CreateApiKeyDto) {
  const created = await handleCreateApiKey(data);
  if (created) {
    createdKey.value = created;
  }
}

function onDialogOpenChange(open: boolean) {
  showCreateDialog.value = open;
  if (!open) {
    createdKey.value = null;
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('organizations.settings.apiKeysManager.title') }}</CardTitle>
      <CardDescription>
        {{ t('organizations.settings.apiKeysManager.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <ApiKeysManager
        :api-keys="apiKeys"
        :meta="apiKeysMeta"
        :is-loading="apiKeysLoading"
        :search-value="apiKeysSearchInput"
        :can-manage="canManageApiKeys"
        :api-keys-enabled="apiKeysEnabled"
        @update:search-value="(v) => (apiKeysSearchInput = v)"
        @page-change="setApiKeysPage"
        @page-size-change="setApiKeysPageSize"
        @create="showCreateDialog = true"
        @revoke="handleRevokeApiKey"
        @delete="handleDeleteApiKey"
      />
    </CardContent>
  </Card>

  <CreateApiKeyDialog
    :open="showCreateDialog"
    :is-loading="apiKeysLoading"
    :created-key="createdKey"
    @update:open="onDialogOpenChange"
    @submit="onCreateApiKey"
    @copy-key="handleCopyApiKey"
  />
</template>
