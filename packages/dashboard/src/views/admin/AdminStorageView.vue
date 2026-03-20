<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAdminStorage } from '@/composables/useAdminStorage';
import type { SelectedOrganization } from '@/components/admin/audit';

import { PageHeader } from '@/components/ui/page-header';
import { OrganizationSearchFilter } from '@/components/admin/audit';
import {
  StorageSummaryCards,
  StorageGrowthChart,
  StorageByTypeChart,
  StorageByResourceChart,
  StorageByOrgTable,
} from '@/components/admin/storage';

const { t } = useI18n();

const { storageStats, isLoading, selectedOrganizationId, fetchStorageStats, formatBytes } =
  useAdminStorage();

const selectedOrganization = ref<SelectedOrganization | null>(null);

watch(selectedOrganization, (org) => {
  selectedOrganizationId.value = org?.id ?? undefined;
});

onMounted(() => {
  void fetchStorageStats();
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.storage.title')"
      :description="t('admin.storage.description')"
    >
      <template #actions>
        <OrganizationSearchFilter v-model="selectedOrganization" />
      </template>
    </PageHeader>

    <StorageSummaryCards
      :summary="storageStats?.summary ?? null"
      :loading="isLoading"
      :format-bytes="formatBytes"
    />

    <div class="grid grid-rows-1 gap-4 md:grid-cols-12">
      <div class="md:col-span-8">
        <StorageGrowthChart
          :data="storageStats?.growth ?? []"
          :loading="isLoading"
          :format-bytes="formatBytes"
        />
      </div>
      <div class="flex flex-col gap-4 md:col-span-4">
        <StorageByTypeChart
          :data="storageStats?.byMimeType ?? []"
          :loading="isLoading"
          :format-bytes="formatBytes"
        />
        <StorageByResourceChart
          :data="storageStats?.byResourceType ?? []"
          :loading="isLoading"
          :format-bytes="formatBytes"
        />
      </div>
    </div>

    <StorageByOrgTable :format-bytes="formatBytes" />
  </div>
</template>
