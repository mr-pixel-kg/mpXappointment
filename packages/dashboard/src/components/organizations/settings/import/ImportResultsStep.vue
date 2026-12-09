<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import ImportResultTable from './ImportResultTable.vue';
import type { BulkImportResult } from '@/types';

defineProps<{
  results: BulkImportResult[];
}>();

const emit = defineEmits<{
  reset: [];
  'download-report': [];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="space-y-6">
    <ImportResultTable
      :results="results"
      variant="results"
    />

    <div class="flex justify-end gap-2">
      <Button
        variant="outline"
        @click="emit('download-report')"
      >
        {{ t('bulk.import.results.downloadReport') }}
      </Button>
      <Button @click="emit('reset')">
        {{ t('bulk.import.results.importAnother') }}
      </Button>
    </div>
  </div>
</template>
