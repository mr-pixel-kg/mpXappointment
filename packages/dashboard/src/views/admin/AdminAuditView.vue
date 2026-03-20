<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import type { AuditLogResponseDto } from '@/types';

import { PageHeader } from '@/components/ui/page-header';
import { AuditTable } from '@/components/admin/audit';

const { t } = useI18n();
const router = useRouter();

function handleRowClick(log: AuditLogResponseDto) {
  router.push({ name: 'admin-audit-detail', params: { auditLogId: log.id } });
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.audit.title')"
      :description="t('admin.audit.description')"
    />

    <AuditTable @row-click="handleRowClick" />
  </div>
</template>
