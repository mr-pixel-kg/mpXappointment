<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PaginationMeta } from '@/types';

const props = withDefaults(
  defineProps<{
    meta: PaginationMeta | null;
    pageSizes?: number[];
    isLoading?: boolean;
  }>(),
  {
    pageSizes: () => [10, 20, 50],
  },
);

const emit = defineEmits<{
  pageChange: [page: number];
  pageSizeChange: [size: number];
}>();

const { t } = useI18n();

const currentPage = computed(() => props.meta?.currentPage ?? 1);
const totalPages = computed(() => Math.max(props.meta?.totalPages ?? 1, 1));
const pageSize = computed(() => props.meta?.itemsPerPage ?? props.pageSizes[0]);
const totalItems = computed(() => props.meta?.totalItems ?? 0);
const isVisible = computed(() => totalItems.value > Math.min(...props.pageSizes));

function handlePageSizeChange(value: unknown) {
  if (value != null) emit('pageSizeChange', Number(value));
}
</script>

<template>
  <div
    v-if="isVisible"
    class="flex items-center justify-between gap-4"
  >
    <div class="text-muted-foreground flex items-center gap-2 text-sm">
      <span>{{ t('common.labels.rowsPerPage') }}</span>
      <Select
        :model-value="String(pageSize)"
        @update:model-value="handlePageSizeChange"
      >
        <SelectTrigger
          size="sm"
          class="w-18"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="size in pageSizes"
            :key="size"
            :value="String(size)"
          >
            {{ size }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
    <div class="flex items-center gap-2">
      <span class="text-muted-foreground text-sm">
        {{ t('common.labels.pageOf', { current: currentPage, total: totalPages }) }}
      </span>
      <Button
        variant="outline"
        size="icon-sm"
        :aria-label="t('common.actions.previous')"
        :disabled="currentPage <= 1 || isLoading"
        @click="emit('pageChange', currentPage - 1)"
      >
        <ChevronLeft />
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        :aria-label="t('common.actions.next')"
        :disabled="currentPage >= totalPages || isLoading"
        @click="emit('pageChange', currentPage + 1)"
      >
        <ChevronRight />
      </Button>
    </div>
  </div>
</template>
