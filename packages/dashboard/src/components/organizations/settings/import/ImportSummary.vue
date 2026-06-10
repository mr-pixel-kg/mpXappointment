<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { BulkImportResult } from '@/types';

const props = defineProps<{
  results: BulkImportResult[];
  variant: 'preview' | 'results';
}>();

const { t } = useI18n();

const aggregate = computed(() => ({
  created: props.results.reduce((sum, r) => sum + r.created, 0),
  updated: props.results.reduce((sum, r) => sum + r.updated, 0),
  skipped: props.results.reduce((sum, r) => sum + r.skipped, 0),
  failed: props.results.reduce((sum, r) => sum + r.failed, 0),
}));

const items = computed(() => {
  const labels =
    props.variant === 'preview'
      ? {
          created: 'bulk.import.preview.toCreate',
          updated: 'bulk.import.preview.toUpdate',
          skipped: 'bulk.import.preview.toSkip',
          failed: 'bulk.import.preview.errors',
        }
      : {
          created: 'bulk.import.results.created',
          updated: 'bulk.import.results.updated',
          skipped: 'bulk.import.results.skipped',
          failed: 'bulk.import.results.failed',
        };

  return [
    {
      key: 'created',
      dot: 'bg-emerald-500',
      count: aggregate.value.created,
      label: labels.created,
    },
    { key: 'updated', dot: 'bg-blue-500', count: aggregate.value.updated, label: labels.updated },
    {
      key: 'skipped',
      dot: 'bg-muted-foreground',
      count: aggregate.value.skipped,
      label: labels.skipped,
    },
    { key: 'failed', dot: 'bg-destructive', count: aggregate.value.failed, label: labels.failed },
  ];
});
</script>

<template>
  <dl class="flex flex-wrap items-center gap-x-6 gap-y-3">
    <div
      v-for="item in items"
      :key="item.key"
      class="flex items-center gap-2"
    >
      <span
        :class="item.dot"
        class="size-2 shrink-0 rounded-full"
      />
      <dd class="text-foreground text-lg font-semibold tabular-nums">
        {{ item.count }}
      </dd>
      <dt class="text-muted-foreground text-sm">
        {{ t(item.label) }}
      </dt>
    </div>
  </dl>
</template>
