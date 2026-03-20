<script setup lang="ts">
import type { ChartConfig } from '@/components/ui/chart';
import { computed } from 'vue';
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
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';

interface CalendarData {
  calendarId: string;
  calendarName: string;
  count: number;
  percentage: number;
  fill: string;
}

interface Props {
  data: CalendarData[];
  total: number;
  title: string;
  description: string;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
});

const chartConfig = computed(() => {
  const config: ChartConfig = {};
  props.data.forEach((item) => {
    config[item.calendarId] = {
      label: item.calendarName,
      color: item.fill,
    };
  });
  return config;
});

const formatTooltip = (d: { data?: CalendarData } | CalendarData) => {
  const data = ('data' in d && d.data ? d.data : d) as CalendarData;
  if (!data?.calendarName) return '';
  return `
    <div class="border-border/50 bg-background grid min-w-[8rem] items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <div class="flex items-center gap-2">
        <div class="size-2.5 shrink-0 rounded-[2px]" style="background-color: ${data.fill}"></div>
        <span class="text-muted-foreground">${data.calendarName}</span>
        <span class="text-foreground ml-auto font-mono font-medium tabular-nums">${data.count.toLocaleString()}</span>
      </div>
    </div>
  `;
};
</script>

<template>
  <Card class="flex flex-col">
    <CardHeader class="items-center pb-0">
      <template v-if="props.loading">
        <Skeleton class="h-5 w-36" />
        <Skeleton class="h-4 w-48" />
      </template>
      <template v-else>
        <CardTitle>{{ props.title }}</CardTitle>
        <CardDescription>{{ props.description }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent class="flex-1 pb-0">
      <template v-if="props.loading">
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
          <VisSingleContainer
            :data="props.data"
            :margin="{ top: 30, bottom: 30 }"
          >
            <VisDonut
              :value="(d: CalendarData) => d.count"
              :color="(d: CalendarData) => d.fill"
              :arc-width="30"
              :central-label-offset-y="10"
              :central-label="props.total.toLocaleString()"
              central-sub-label="Total"
            />
            <ChartTooltip
              :triggers="{
                [Donut.selectors.segment]: formatTooltip,
              }"
            />
          </VisSingleContainer>
        </ChartContainer>
      </template>
    </CardContent>
    <CardFooter class="flex-col gap-2 text-sm">
      <template v-if="props.loading">
        <div class="flex flex-wrap items-center justify-center gap-4">
          <Skeleton
            v-for="i in 3"
            :key="i"
            class="h-4 w-24"
          />
        </div>
      </template>
      <template v-else>
        <div class="flex flex-wrap items-center justify-center gap-4">
          <div
            v-for="item in props.data"
            :key="item.calendarId"
            class="flex items-center gap-1.5"
          >
            <span
              class="size-2.5 shrink-0 rounded-[2px]"
              :style="{ backgroundColor: item.fill }"
            />
            <span class="text-muted-foreground text-xs">
              {{ item.calendarName }} ({{ item.count }})
            </span>
          </div>
        </div>
      </template>
    </CardFooter>
  </Card>
</template>
