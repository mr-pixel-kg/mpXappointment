<script setup lang="ts">
import type { ChartConfig } from '@/components/ui/chart';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { VisAxis, VisLine, VisXYContainer } from '@unovis/vue';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartContainer, ChartCrosshair, ChartTooltip } from '@/components/ui/chart';
import type { StorageGrowthItem } from '@/types';

interface ChartData {
  date: Date;
  storage: number;
}

const props = withDefaults(
  defineProps<{
    data: StorageGrowthItem[];
    loading?: boolean;
    formatBytes: (bytes: string | number) => string;
  }>(),
  { loading: false },
);

const { t, locale } = useI18n();

const chartConfig = computed<ChartConfig>(() => ({
  storage: {
    label: t('admin.storage.growth'),
    color: 'var(--chart-1)',
  },
}));

const MIN_MONTHS = 4;

const chartData = computed<ChartData[]>(() => {
  const mapped = props.data.map((item) => ({
    date: new Date(item.month + '-01'),
    storage: Number(item.cumulativeSize),
  }));

  if (mapped.length >= MIN_MONTHS) return mapped;

  const now = new Date();
  const earliest =
    mapped.length > 0 ? mapped[0].date : new Date(now.getFullYear(), now.getMonth(), 1);
  const totalNeeded = MIN_MONTHS - mapped.length;
  const padding: ChartData[] = Array.from({ length: totalNeeded }, (_, i) => {
    const d = new Date(earliest.getFullYear(), earliest.getMonth() - totalNeeded + i, 1);
    return { date: d, storage: 0 };
  });

  return [...padding, ...mapped];
});

const getTickValues = computed(() => {
  if (chartData.value.length <= 6) return chartData.value.map((d) => d.date);
  if (chartData.value.length > 24) {
    return chartData.value.filter((d) => d.date.getMonth() === 0).map((d) => d.date);
  }
  if (chartData.value.length > 12) {
    return chartData.value.filter((_, i) => i % 3 === 0).map((d) => d.date);
  }
  return chartData.value.filter((_, i) => i % 2 === 0).map((d) => d.date);
});

const formatTickLabel = (d: number) => {
  const date = new Date(d);
  if (chartData.value.length > 24) {
    return date.toLocaleDateString(locale.value, { year: 'numeric' });
  }
  if (chartData.value.length > 12) {
    return date.toLocaleDateString(locale.value, { month: 'short', year: '2-digit' });
  }
  return date.toLocaleDateString(locale.value, { month: 'short' });
};

const formatYAxisLabel = (d: number) => {
  if (d <= 0) return '0 B';
  return props.formatBytes(d);
};

const crosshairTemplate = (_data: Record<string, unknown>) => {
  const data = ('data' in _data ? _data.data : _data) as ChartData;
  const label = new Date(data.date).toLocaleDateString(locale.value, {
    month: 'short',
    year: 'numeric',
  });
  const value = props.formatBytes(data.storage);
  return `<div class="border-border/50 bg-background rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
    <div class="font-medium">${label}</div>
    <div class="text-foreground font-mono font-medium tabular-nums">${value}</div>
  </div>`;
};

const x = (d: ChartData) => d.date;
const y = (d: ChartData) => d.storage;
</script>

<template>
  <Card class="flex h-full flex-col">
    <CardHeader>
      <template v-if="loading">
        <Skeleton class="h-5 w-32" />
        <Skeleton class="h-4 w-48" />
      </template>
      <template v-else>
        <CardTitle>{{ t('admin.storage.growth') }}</CardTitle>
        <CardDescription>{{ t('admin.storage.growthDescription') }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent class="flex flex-1 flex-col px-2 pb-4 sm:px-6">
      <template v-if="loading">
        <Skeleton class="h-[250px] w-full" />
      </template>
      <template v-else>
        <ChartContainer
          :config="chartConfig"
          class="aspect-auto h-full min-h-[250px] w-full flex-1"
          cursor
        >
          <VisXYContainer
            :data="chartData"
            :margin="{ left: 8 }"
            :y-domain="[0, undefined]"
          >
            <VisLine
              :x="x"
              :y="y"
              :color="chartConfig.storage.color"
            />
            <VisAxis
              type="x"
              :x="x"
              :tick-line="false"
              :domain-line="false"
              :grid-line="false"
              :tick-format="formatTickLabel"
              :tick-values="getTickValues"
            />
            <VisAxis
              type="y"
              :num-ticks="3"
              :tick-line="false"
              :domain-line="false"
              :tick-format="formatYAxisLabel"
            />
            <ChartTooltip />
            <ChartCrosshair
              :template="crosshairTemplate"
              :color="chartConfig.storage.color"
            />
          </VisXYContainer>
        </ChartContainer>
      </template>
    </CardContent>
  </Card>
</template>
