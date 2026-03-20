<script setup lang="ts">
import type { PeakDayItem } from '@/types/stats.types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  data: PeakDayItem[];
  maxCount: number;
  title: string;
  description: string;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
});
</script>

<template>
  <Card>
    <CardHeader>
      <template v-if="props.loading">
        <Skeleton class="h-5 w-28" />
        <Skeleton class="h-4 w-40" />
      </template>
      <template v-else>
        <CardTitle>{{ props.title }}</CardTitle>
        <CardDescription>{{ props.description }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent>
      <div class="space-y-3">
        <template v-if="props.loading">
          <div
            v-for="i in 7"
            :key="i"
            class="flex items-center gap-3"
          >
            <Skeleton class="h-4 w-8 flex-shrink-0" />
            <Skeleton class="h-2 flex-1 rounded-full" />
            <Skeleton class="h-4 w-6 flex-shrink-0" />
          </div>
        </template>
        <template v-else>
          <div
            v-for="day in props.data"
            :key="day.dayOfWeek"
            class="flex items-center gap-3"
          >
            <span class="text-muted-foreground w-8 flex-shrink-0 text-xs">
              {{ day.dayName.slice(0, 3) }}
            </span>
            <div class="bg-muted h-2 flex-1 overflow-hidden rounded-full">
              <div
                class="bg-primary h-full rounded-full transition-all duration-500"
                :style="{
                  width: `${props.maxCount ? (day.count / props.maxCount) * 100 : 0}%`,
                }"
              />
            </div>
            <span class="text-muted-foreground w-8 flex-shrink-0 text-right text-xs tabular-nums">
              {{ day.count }}
            </span>
          </div>
        </template>
      </div>
    </CardContent>
  </Card>
</template>
