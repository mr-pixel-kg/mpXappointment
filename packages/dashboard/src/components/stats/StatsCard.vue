<script setup lang="ts">
import type { Component } from 'vue';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  title: string;
  value: number | string;
  icon: Component;
  delta?: number;
  deltaPercent?: number;
  deltaColor?: 'emerald' | 'amber' | 'red';
  hideDelta?: boolean;
  unit?: string;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  delta: 0,
  deltaPercent: 0,
  deltaColor: 'emerald',
  hideDelta: false,
  unit: '',
  loading: false,
});

const deltaColorClasses = {
  emerald: 'text-emerald-600',
  amber: 'text-amber-600',
  red: 'text-red-600',
};
</script>

<template>
  <Card class="h-[148px]">
    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
      <template v-if="props.loading">
        <Skeleton class="h-4 w-24" />
        <Skeleton class="h-4 w-4" />
      </template>
      <template v-else>
        <CardTitle class="text-sm font-medium">
          {{ props.title }}
        </CardTitle>
        <component
          :is="props.icon"
          class="text-muted-foreground h-4 w-4"
        />
      </template>
    </CardHeader>
    <CardContent class="space-y-1">
      <template v-if="props.loading">
        <Skeleton class="h-8 w-20" />
        <Skeleton class="h-4 w-32" />
      </template>
      <template v-else>
        <div class="text-2xl font-bold tabular-nums">
          {{ typeof props.value === 'number' ? props.value.toLocaleString() : props.value
          }}{{ props.unit }}
        </div>
        <p
          class="text-muted-foreground text-xs"
          :class="{ invisible: props.hideDelta }"
        >
          <span :class="deltaColorClasses[props.deltaColor]">
            {{ props.delta >= 0 ? '+' : '' }}{{ Number(props.deltaPercent.toFixed(1)) }}%
          </span>
          <slot name="delta-label" />
        </p>
      </template>
    </CardContent>
  </Card>
</template>
