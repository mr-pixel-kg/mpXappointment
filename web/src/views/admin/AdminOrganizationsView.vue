<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import type { AdminOrganizationResponseDto } from '@/types';

import { PageHeader } from '@/components/ui/page-header';
import { OrganizationsTable } from '@/components/admin/organizations';

const { t } = useI18n();
const router = useRouter();

function handleRowClick(org: AdminOrganizationResponseDto) {
  router.push({ name: 'admin-organization-detail', params: { organizationId: org.id } });
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.organizations.title')"
      :description="t('admin.organizations.description')"
    />

    <OrganizationsTable @row-click="handleRowClick" />
  </div>
</template>
