<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { StorageByResourceTypeItem } from '@/types';

const props = withDefaults(
  defineProps<{
    data: StorageByResourceTypeItem[];
    loading?: boolean;
    formatBytes: (bytes: string | number) => string;
  }>(),
  { loading: false },
);

const { t } = useI18n();

const maxSize = computed(() => {
  if (!props.data.length) return 0;
  return Math.max(...props.data.map((d) => Number(d.totalSize)));
});
</script>

<template>
  <Card class="flex flex-1 flex-col">
    <CardHeader>
      <template v-if="loading">
        <Skeleton class="h-5 w-28" />
        <Skeleton class="h-4 w-40" />
      </template>
      <template v-else>
        <CardTitle>{{ t('admin.storage.byResourceType') }}</CardTitle>
        <CardDescription>{{ t('admin.storage.byResourceTypeDescription') }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent>
      <div class="space-y-3">
        <template v-if="loading">
          <div
            v-for="i in 4"
            :key="i"
            class="flex items-center gap-3"
          >
            <Skeleton class="h-4 w-20 flex-shrink-0" />
            <Skeleton class="h-2 flex-1 rounded-full" />
            <Skeleton class="h-4 w-14 flex-shrink-0" />
          </div>
        </template>
        <template v-else>
          <div
            v-for="item in data"
            :key="item.resourceType"
            class="flex items-center gap-3"
          >
            <span class="text-muted-foreground w-20 flex-shrink-0 truncate text-xs capitalize">
              {{ item.resourceType }}
            </span>
            <div class="bg-muted h-2 flex-1 overflow-hidden rounded-full">
              <div
                class="bg-primary h-full rounded-full transition-all duration-500"
                :style="{
                  width: `${maxSize ? (Number(item.totalSize) / maxSize) * 100 : 0}%`,
                }"
              />
            </div>
            <span class="text-muted-foreground w-16 flex-shrink-0 text-right text-xs tabular-nums">
              {{ formatBytes(item.totalSize) }}
            </span>
          </div>
        </template>
      </div>
    </CardContent>
  </Card>
</template>
