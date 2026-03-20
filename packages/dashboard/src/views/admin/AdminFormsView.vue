<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import type { AdminFormResponseDto } from '@/types';

import { PageHeader } from '@/components/ui/page-header';
import { AdminFormsTable } from '@/components/admin/forms';

const { t } = useI18n();
const router = useRouter();

function handleRowClick(form: AdminFormResponseDto, organizationId: string) {
  router.push({
    name: 'admin-form-detail',
    params: {
      organizationId,
      formId: form.id,
    },
  });
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.forms.title')"
      :description="t('admin.forms.description')"
    />

    <AdminFormsTable @row-click="handleRowClick" />
  </div>
</template>
