<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { cn } from '@/lib/utils';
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
    { key: 'created', count: aggregate.value.created, label: labels.created, danger: false },
    { key: 'updated', count: aggregate.value.updated, label: labels.updated, danger: false },
    { key: 'skipped', count: aggregate.value.skipped, label: labels.skipped, danger: false },
    {
      key: 'failed',
      count: aggregate.value.failed,
      label: labels.failed,
      danger: aggregate.value.failed > 0,
    },
  ].filter((item) => item.count > 0);
});
</script>

<template>
  <dl
    v-if="items.length"
    class="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"
  >
    <div
      v-for="item in items"
      :key="item.key"
      class="flex items-baseline gap-1.5"
    >
      <dd
        :class="
          cn(
            'font-semibold tabular-nums',
            item.danger ? 'text-destructive' : 'text-foreground',
          )
        "
      >
        {{ item.count }}
      </dd>
      <dt :class="cn(item.danger ? 'text-destructive' : 'text-muted-foreground')">
        {{ t(item.label) }}
      </dt>
    </div>
  </dl>
</template>
