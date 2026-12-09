<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ImportSummary from './ImportSummary.vue';
import { resourceTypeLabelKey } from './resource-types';
import type { BulkImportResult, BulkResourceType, BulkRowStatus } from '@/types';

const props = defineProps<{
  results: BulkImportResult[];
  variant: 'preview' | 'results';
}>();

const { t } = useI18n();

const active = ref<BulkResourceType | undefined>(props.results[0]?.resourceType);

watch(
  () => props.results,
  (results) => {
    if (!results.some((r) => r.resourceType === active.value)) {
      active.value = results[0]?.resourceType;
    }
  },
);

const current = computed(
  () => props.results.find((r) => r.resourceType === active.value) ?? props.results[0],
);

function statusLabel(status: BulkRowStatus) {
  return props.variant === 'preview'
    ? t(`bulk.import.status.${status}`)
    : t(`bulk.import.results.${status}`);
}
</script>

<template>
  <div class="space-y-4">
    <ImportSummary
      :results="results"
      :variant="variant"
    />

    <Tabs
      v-if="results.length > 1"
      v-model="active"
    >
      <TabsList>
        <TabsTrigger
          v-for="result in results"
          :key="result.resourceType"
          :value="result.resourceType"
        >
          {{ t(resourceTypeLabelKey(result.resourceType)) }}
          <Badge
            v-if="result.failed > 0"
            variant="destructive"
            class="h-5 min-w-5 px-1.5 tabular-nums"
          >
            {{ result.failed }}
          </Badge>
        </TabsTrigger>
      </TabsList>
    </Tabs>

    <div class="max-h-96 overflow-auto rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead class="w-16">
              {{ t('bulk.import.preview.row') }}
            </TableHead>
            <TableHead>{{ t('bulk.import.preview.identifier') }}</TableHead>
            <TableHead class="w-32">
              {{ t('bulk.import.preview.status') }}
            </TableHead>
            <TableHead>{{ t('bulk.import.preview.message') }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="row in current?.results ?? []"
            :key="row.row"
          >
            <TableCell class="text-muted-foreground tabular-nums">
              {{ row.row }}
            </TableCell>
            <TableCell class="font-medium">
              {{ row.identifier || '' }}
            </TableCell>
            <TableCell>
              <Badge
                v-if="row.status === 'failed'"
                variant="destructive"
              >
                {{ statusLabel(row.status) }}
              </Badge>
              <Badge
                v-else-if="row.status === 'skipped'"
                variant="outline"
              >
                {{ statusLabel(row.status) }}
              </Badge>
              <span
                v-else
                class="text-muted-foreground"
              >{{ statusLabel(row.status) }}</span>
            </TableCell>
            <TableCell
              :class="row.status === 'failed' ? 'text-destructive' : 'text-muted-foreground'"
              class="whitespace-normal"
            >
              {{ row.reason || '' }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </div>
</template>
