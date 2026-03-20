<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const hours = ['9', '10', '11', '12', '1', '2', '3', '4'];
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface AppointmentBlock {
  top: string;
  height: string;
  class: string;
  textClass: string;
  labelKey: string;
}

const appointments: Record<number, AppointmentBlock[]> = {
  0: [
    {
      top: '0%',
      height: '22%',
      class: 'bg-blue-500/15',
      textClass: 'text-blue-700 dark:text-blue-400',
      labelKey: 'auth.showcase.mockup.calendar.consultation',
    },
    {
      top: '50%',
      height: '18%',
      class: 'bg-violet-500/15',
      textClass: 'text-violet-700 dark:text-violet-400',
      labelKey: 'auth.showcase.mockup.calendar.followUp',
    },
  ],
  1: [
    {
      top: '28%',
      height: '16%',
      class: 'bg-emerald-500/15',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      labelKey: 'auth.showcase.mockup.calendar.checkUp',
    },
  ],
  2: [
    {
      top: '52%',
      height: '22%',
      class: 'bg-amber-500/15',
      textClass: 'text-amber-700 dark:text-amber-400',
      labelKey: 'auth.showcase.mockup.calendar.planning',
    },
  ],
  3: [
    {
      top: '6%',
      height: '18%',
      class: 'bg-rose-500/15',
      textClass: 'text-rose-700 dark:text-rose-400',
      labelKey: 'auth.showcase.mockup.calendar.review',
    },
    {
      top: '62%',
      height: '14%',
      class: 'bg-blue-500/15',
      textClass: 'text-blue-700 dark:text-blue-400',
      labelKey: 'auth.showcase.mockup.calendar.call',
    },
  ],
  4: [
    {
      top: '34%',
      height: '20%',
      class: 'bg-emerald-500/15',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      labelKey: 'auth.showcase.mockup.calendar.onboarding',
    },
    {
      top: '72%',
      height: '16%',
      class: 'bg-violet-500/15',
      textClass: 'text-violet-700 dark:text-violet-400',
      labelKey: 'auth.showcase.mockup.calendar.debrief',
    },
  ],
};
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
          {{ t('auth.showcase.mockup.calendar.week') }}
        </div>
        <div class="text-muted-foreground px-2 py-0.5">
          {{ t('auth.showcase.mockup.calendar.month') }}
        </div>
        <div class="text-muted-foreground px-2 py-0.5">
          {{ t('auth.showcase.mockup.calendar.list') }}
        </div>
      </div>
    </div>

    <div class="flex items-center justify-between border-b px-3 py-1.5">
      <div class="flex items-center gap-2 text-[10px]">
        <span class="text-muted-foreground">&lt;</span>
        <span class="text-foreground font-medium">
          {{ t('auth.showcase.mockup.calendar.today') }}
        </span>
        <span class="text-muted-foreground">&gt;</span>
      </div>
      <span class="text-foreground text-[10px] font-medium">
        {{ t('auth.showcase.mockup.calendar.monthYear') }}
      </span>
    </div>

    <div
      class="grid border-b"
      style="grid-template-columns: 28px repeat(7, 1fr)"
    >
      <div class="border-r" />
      <div
        v-for="(day, i) in days"
        :key="day"
        class="text-muted-foreground py-1 text-center text-[8px]"
        :class="i < 6 ? 'border-r' : ''"
      >
        {{ day }}
      </div>
    </div>

    <div
      class="grid flex-1 overflow-hidden"
      style="grid-template-columns: 28px repeat(7, 1fr)"
    >
      <div class="border-r">
        <div
          v-for="hour in hours"
          :key="hour"
          class="text-muted-foreground border-b border-dashed pr-1 text-right text-[8px] leading-none"
          :style="{ height: `${100 / hours.length}%` }"
        >
          <span class="-mt-1.5 inline-block">{{ hour }}</span>
        </div>
      </div>

      <div
        v-for="(day, i) in days"
        :key="day"
        class="relative"
        :class="i < 6 ? 'border-r' : ''"
      >
        <div
          v-for="n in hours.length"
          :key="n"
          class="border-b border-dashed"
          :style="{ height: `${100 / hours.length}%` }"
        />

        <div
          v-for="(block, j) in appointments[i] || []"
          :key="j"
          class="absolute right-0.5 left-0.5 overflow-hidden rounded-sm px-1 py-0.5"
          :class="block.class"
          :style="{ top: block.top, height: block.height }"
        >
          <div
            class="truncate text-[7px] leading-tight font-medium"
            :class="block.textClass"
          >
            {{ t(block.labelKey) }}
          </div>
        </div>

        <div
          v-if="i === 2"
          class="bg-primary absolute right-0 left-0"
          style="top: 38%; height: 2px"
        >
          <div class="bg-primary absolute -top-[3px] -left-[3px] size-2 rounded-full" />
        </div>
      </div>
    </div>
  </div>
</template>
