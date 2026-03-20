<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Plus } from 'lucide-vue-next';
import type { AdminOrganizationResponseDto } from '@/types';

import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { OrganizationsTable, CreateOrganizationDialog } from '@/components/admin/organizations';

const { t } = useI18n();
const router = useRouter();

const showCreateDialog = ref(false);
const tableRef = ref<InstanceType<typeof OrganizationsTable> | null>(null);

function handleRowClick(org: AdminOrganizationResponseDto) {
  router.push({ name: 'admin-organization-detail', params: { organizationId: org.id } });
}

function handleCreated() {
  tableRef.value?.refresh();
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <PageHeader
        :title="t('admin.organizations.title')"
        :description="t('admin.organizations.description')"
      />
      <Button @click="showCreateDialog = true">
        <Plus class="mr-2 h-4 w-4" />
        {{ t('admin.organizations.create.button') }}
      </Button>
    </div>

    <OrganizationsTable
      ref="tableRef"
      @row-click="handleRowClick"
    />

    <CreateOrganizationDialog
      v-model:open="showCreateDialog"
      @created="handleCreated"
    />
  </div>
</template>
