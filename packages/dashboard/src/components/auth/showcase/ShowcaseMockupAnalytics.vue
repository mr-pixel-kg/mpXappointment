<script setup lang="ts">
import { markRaw } from 'vue';
import { useI18n } from 'vue-i18n';
import { TrendingUp, TrendingDown } from 'lucide-vue-next';

const { t } = useI18n();

const stats = [
  {
    labelKey: 'auth.showcase.mockup.analytics.appointments',
    value: '1,284',
    delta: '12.5%',
    deltaClass: 'text-emerald-600',
    icon: markRaw(TrendingUp),
  },
  {
    labelKey: 'auth.showcase.mockup.analytics.thisWeek',
    value: '47',
    delta: '8.3%',
    deltaClass: 'text-emerald-600',
    icon: markRaw(TrendingUp),
  },
  {
    labelKey: 'auth.showcase.mockup.analytics.cancellation',
    value: '4.2%',
    delta: '2.1%',
    deltaClass: 'text-emerald-600',
    icon: markRaw(TrendingDown),
  },
];

const barHeights = [35, 52, 68, 45, 78, 62, 88, 42, 55, 95, 72, 58, 82, 48];
</script>

<template>
  <div class="bg-background pointer-events-none flex h-full flex-col rounded-lg border shadow-sm">
    <div class="flex items-center gap-2 border-b px-3 py-2">
      <div class="flex gap-1.5">
        <div class="bg-destructive/60 size-2.5 rounded-full" />
        <div class="size-2.5 rounded-full bg-yellow-500/60" />
        <div class="size-2.5 rounded-full bg-green-500/60" />
      </div>
      <div class="flex gap-1 text-[10px]">
        <div class="bg-muted text-foreground rounded px-2 py-0.5 font-medium">
          {{ t('auth.showcase.mockup.analytics.overview') }}
        </div>
        <div class="text-muted-foreground px-2 py-0.5">
          {{ t('auth.showcase.mockup.analytics.reports') }}
        </div>
      </div>
    </div>

    <div class="grid grid-cols-3 gap-2 border-b px-3 py-2.5">
      <div
        v-for="stat in stats"
        :key="stat.labelKey"
        class="flex flex-col gap-0.5"
      >
        <span class="text-muted-foreground text-[8px]">{{ t(stat.labelKey) }}</span>
        <span class="text-foreground text-sm font-bold tabular-nums">{{ stat.value }}</span>
        <span
          class="flex items-center gap-0.5 text-[8px]"
          :class="stat.deltaClass"
        >
          <component
            :is="stat.icon"
            class="size-2.5"
          />
          {{ stat.delta }}
        </span>
      </div>
    </div>

    <div class="flex flex-1 flex-col px-3 py-2">
      <span class="text-muted-foreground mb-2 text-[8px]">
        {{ t('auth.showcase.mockup.analytics.appointmentsPerDay') }}
      </span>
      <div class="flex flex-1 items-end gap-[3px]">
        <div
          v-for="(height, i) in barHeights"
          :key="i"
          class="bg-foreground flex-1 rounded-t-sm"
          :class="i === 9 ? 'opacity-25' : 'opacity-10'"
          :style="{ height: `${height}%` }"
        />
      </div>
      <div class="mt-1 flex">
        <div
          v-for="(label, i) in ['', '', '', '', '', '', 'W1', '', '', '', '', '', '', 'W2']"
          :key="i"
          class="text-muted-foreground flex-1 text-center text-[7px]"
        >
          {{ label }}
        </div>
      </div>
    </div>
  </div>
</template>
