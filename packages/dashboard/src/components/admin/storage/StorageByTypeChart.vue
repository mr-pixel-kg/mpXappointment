<script setup lang="ts">
import type { ChartConfig } from '@/components/ui/chart';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Donut } from '@unovis/ts';
import { VisDonut, VisSingleContainer } from '@unovis/vue';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  componentToString,
} from '@/components/ui/chart';
import type { StorageByMimeTypeItem } from '@/types';

const props = withDefaults(
  defineProps<{
    data: StorageByMimeTypeItem[];
    loading?: boolean;
    formatBytes: (bytes: string | number) => string;
  }>(),
  { loading: false },
);

const { t } = useI18n();

const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'hsl(var(--primary))',
  'hsl(var(--secondary))',
  'hsl(var(--accent))',
];

function toKey(mimeType: string): string {
  return mimeType.replaceAll('/', '-');
}

type ChartData = Record<string, unknown> & { _key: string; _label: string; fill: string };

const chartData = computed<ChartData[]>(() =>
  props.data.map((item) => {
    const key = toKey(item.mimeType);
    return {
      [key]: item.count,
      _key: key,
      _label: item.mimeType,
      fill: `var(--color-${key})`,
    };
  }),
);

const totalFiles = computed(() => props.data.reduce((sum, d) => sum + d.count, 0));

const chartConfig = computed<ChartConfig>(() => {
  const config: ChartConfig = {};
  props.data.forEach((item, i) => {
    config[toKey(item.mimeType)] = {
      label: item.mimeType,
      color: COLORS[i % COLORS.length],
    };
  });
  return config;
});
</script>

<template>
  <Card class="flex flex-col">
    <CardHeader class="items-center pb-0">
      <template v-if="loading">
        <Skeleton class="h-5 w-36" />
        <Skeleton class="h-4 w-48" />
      </template>
      <template v-else>
        <CardTitle>{{ t('admin.storage.byMimeType') }}</CardTitle>
        <CardDescription>{{ t('admin.storage.byMimeTypeDescription') }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent class="flex-1 pb-0">
      <template v-if="loading">
        <div class="mx-auto aspect-square max-h-[250px]">
          <div class="flex h-full items-center justify-center">
            <Skeleton class="h-[190px] w-[190px] rounded-full" />
          </div>
        </div>
      </template>
      <template v-else>
        <ChartContainer
          :config="chartConfig"
          class="mx-auto aspect-square max-h-[250px]"
          :style="{
            '--vis-donut-central-label-font-size': 'var(--text-3xl)',
            '--vis-donut-central-label-font-weight': 'var(--font-weight-bold)',
            '--vis-donut-central-label-text-color': 'var(--foreground)',
            '--vis-donut-central-sub-label-text-color': 'var(--muted-foreground)',
          }"
        >
          <VisSingleContainer :data="chartData" :margin="{ top: 30, bottom: 30 }">
            <VisDonut
              :value="(d: ChartData) => d[d._key] as number"
              :color="(d: ChartData) => d.fill"
              :arc-width="30"
              :central-label-offset-y="10"
              :central-label="totalFiles.toLocaleString()"
              :central-sub-label="t('admin.storage.table.files')"
            />
            <ChartTooltip
              :triggers="{
                [Donut.selectors.segment]: componentToString(chartConfig, ChartTooltipContent, {
                  hideLabel: true,
                })!,
              }"
            />
          </VisSingleContainer>
        </ChartContainer>
      </template>
    </CardContent>
    <CardFooter class="flex-col gap-2 text-sm">
      <template v-if="loading">
        <div class="flex flex-wrap items-center justify-center gap-4">
          <Skeleton v-for="i in 3" :key="i" class="h-4 w-24" />
        </div>
      </template>
      <template v-else>
        <div class="flex flex-wrap items-center justify-center gap-4">
          <div v-for="item in chartData" :key="item._key" class="flex items-center gap-1.5">
            <span class="size-2.5 shrink-0 rounded-[2px]" :style="{ backgroundColor: item.fill }" />
            <span class="text-muted-foreground text-xs">
              {{ item._label }} ({{ item[item._key] }})
            </span>
          </div>
        </div>
      </template>
    </CardFooter>
  </Card>
</template>
