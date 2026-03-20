<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { AuditLogDetailResponseDto } from '@/types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

defineProps<{
  metadata: AuditLogDetailResponseDto['metadata'];
  errorMessage?: string | null;
}>();

const { t } = useI18n();

function formatJson(obj: unknown): string {
  if (!obj || (typeof obj === 'object' && Object.keys(obj as object).length === 0)) {
    return '-';
  }
  return JSON.stringify(obj, null, 2);
}
</script>

<template>
  <Card v-if="errorMessage">
    <CardHeader>
      <CardTitle class="text-red-600">
        {{ t('admin.audit.metadata.errorDetails') }}
      </CardTitle>
      <CardDescription>{{ t('admin.audit.metadata.errorDescription') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div
        class="rounded-md border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950"
      >
        <p class="text-sm text-red-800 dark:text-red-200">
          {{ errorMessage }}
        </p>
      </div>
    </CardContent>
  </Card>

  <Card v-if="metadata && Object.keys(metadata).length > 0">
    <CardHeader>
      <CardTitle>{{ t('admin.audit.metadata.additionalMetadata') }}</CardTitle>
      <CardDescription>{{ t('admin.audit.metadata.metadataDescription') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <pre class="bg-muted overflow-auto rounded-md p-4 font-mono text-sm">{{
        formatJson(metadata)
      }}</pre>
    </CardContent>
  </Card>
</template>
