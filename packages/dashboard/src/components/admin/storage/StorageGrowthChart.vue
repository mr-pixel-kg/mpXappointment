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
  value: number;
  label: string;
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
    label: t('admin.storage.growthDescription'),
    color: 'var(--chart-1)',
  },
}));

const chartData = computed<ChartData[]>(() =>
  props.data.map((item) => ({
    date: new Date(item.month + '-01'),
    value: Number(item.cumulativeSize),
    label: props.formatBytes(item.cumulativeSize),
  })),
);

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
    <CardContent class="flex flex-1 flex-col">
      <template v-if="loading">
        <Skeleton class="min-h-40 w-full flex-1" />
      </template>
      <template v-else>
        <ChartContainer :config="chartConfig" class="min-h-40 w-full flex-1" cursor>
          <VisXYContainer
            :data="chartData"
            :margin="{ left: 0, right: 0 }"
            :y-domain="[0, undefined]"
          >
            <VisLine
              :x="(d: ChartData) => d.date"
              :y="(d: ChartData) => d.value"
              :color="chartConfig.storage.color"
            />
            <VisAxis
              type="x"
              :x="(d: ChartData) => d.date"
              :tick-line="false"
              :domain-line="false"
              :grid-line="false"
              :tick-format="formatTickLabel"
              :tick-values="getTickValues"
            />
            <ChartTooltip />
            <ChartCrosshair :color="chartConfig.storage.color" />
          </VisXYContainer>
        </ChartContainer>
      </template>
    </CardContent>
  </Card>
</template>
