<script setup lang="ts">
import type { ChartConfig } from '@/components/ui/chart';
import { computed } from 'vue';
import { VisAxis, VisGroupedBar, VisLine, VisXYContainer } from '@unovis/vue';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartContainer, ChartCrosshair, ChartTooltip } from '@/components/ui/chart';

interface ChartData {
  date: Date;
  value: number;
  label: string;
}

interface Props {
  data: ChartData[];
  timeRange: 'today' | 'week' | 'month' | 'total';
  title: string;
  description: string;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
});

const chartConfig = {
  appointments: {
    label: 'Appointments',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

const totalMonthsSpan = computed(() => {
  if (props.timeRange !== 'total' || props.data.length < 2) return 0;
  const firstDate = props.data[0]?.date;
  const lastDate = props.data[props.data.length - 1]?.date;
  if (!firstDate || !lastDate) return 0;
  const months =
    (lastDate.getFullYear() - firstDate.getFullYear()) * 12 +
    (lastDate.getMonth() - firstDate.getMonth());
  return months;
});

const getTickValues = computed(() => {
  if (props.timeRange !== 'total') return undefined;
  if (props.data.length <= 6) return props.data.map((d) => d.date);

  const months = totalMonthsSpan.value;

  if (months > 24) {
    return props.data.filter((d) => d.date.getMonth() === 0).map((d) => d.date);
  }

  if (months > 12) {
    return props.data.filter((_, i) => i % 3 === 0).map((d) => d.date);
  }

  if (months > 6) {
    return props.data.filter((_, i) => i % 2 === 0).map((d) => d.date);
  }

  return props.data.map((d) => d.date);
});

const formatTickLabel = (d: number) => {
  const date = new Date(d);
  if (props.timeRange === 'total') {
    const months = totalMonthsSpan.value;
    if (months > 24) {
      return date.toLocaleDateString('en-US', { year: 'numeric' });
    }
    if (months > 12) {
      return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    }
    return date.toLocaleDateString('en-US', { month: 'short' });
  }
  if (props.timeRange === 'month') {
    return date.toLocaleDateString('en-US', { day: 'numeric' });
  }
  if (props.timeRange === 'today') {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', hour12: false });
  }
  return date.toLocaleDateString('en-US', { weekday: 'short' });
};
</script>

<template>
  <Card>
    <CardHeader>
      <template v-if="props.loading">
        <Skeleton class="h-5 w-32" />
        <Skeleton class="h-4 w-48" />
      </template>
      <template v-else>
        <CardTitle>{{ props.title }}</CardTitle>
        <CardDescription>{{ props.description }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent>
      <template v-if="props.loading">
        <Skeleton class="h-40 w-full" />
      </template>
      <template v-else>
        <ChartContainer
          v-if="props.timeRange === 'total'"
          :config="chartConfig"
          class="h-40 w-full"
          cursor
        >
          <VisXYContainer
            :data="props.data"
            :margin="{ left: 0, right: 0 }"
            :y-domain="[0, undefined]"
          >
            <VisLine
              :x="(d: ChartData) => d.date"
              :y="(d: ChartData) => d.value"
              :color="chartConfig.appointments.color"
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
            <ChartCrosshair :color="chartConfig.appointments.color" />
          </VisXYContainer>
        </ChartContainer>

        <ChartContainer
          v-else
          :config="chartConfig"
          class="h-40 w-full"
        >
          <VisXYContainer
            :data="props.data"
            :margin="{ left: 0, right: 0 }"
          >
            <VisGroupedBar
              :x="(d: ChartData) => d.date"
              :y="(d: ChartData) => d.value"
              :color="chartConfig.appointments.color"
              :rounded-corners="4"
              :bar-padding="0.3"
            />
            <VisAxis
              type="x"
              :x="(d: ChartData) => d.date"
              :tick-line="false"
              :domain-line="false"
              :grid-line="false"
              :tick-format="formatTickLabel"
              :tick-values="props.data.map((d) => d.date)"
            />
            <ChartTooltip />
          </VisXYContainer>
        </ChartContainer>
      </template>
    </CardContent>
  </Card>
</template>
