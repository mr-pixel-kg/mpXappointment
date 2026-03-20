<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Wrench, Calendar, Clock, Timer, ExternalLink } from 'lucide-vue-next';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Maintenance } from '@/types/status.types';

const props = defineProps<{
  maintenance: Maintenance;
}>();

const { t } = useI18n();
const statusPageUrl = computed(() => import.meta.env.DASHBOARD_STATUS_URL || null);

function parseDate(dateValue: string | null | undefined): Date | null {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  return isNaN(date.getTime()) ? null : date;
}

const startDate = computed(() => parseDate(props.maintenance.startDate));
const endDate = computed(() => parseDate(props.maintenance.endDate));
const hasTimeInfo = computed(() => startDate.value !== null || endDate.value !== null);

function formatDateTime(date: Date): string {
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const duration = computed(() => {
  if (!startDate.value || !endDate.value) return null;

  const diffMs = endDate.value.getTime() - startDate.value.getTime();
  if (diffMs <= 0) return null;

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffHours >= 24) {
    const days = Math.floor(diffHours / 24);
    const hours = diffHours % 24;
    if (hours > 0) {
      return t('status.maintenance.durationDaysHours', { days, hours });
    }
    return t('status.maintenance.durationDays', { days });
  }
  if (diffHours > 0) {
    if (diffMins > 0) {
      return t('status.maintenance.durationHoursMins', { hours: diffHours, mins: diffMins });
    }
    return t('status.maintenance.durationHours', { hours: diffHours });
  }
  return t('status.maintenance.durationMins', { mins: diffMins });
});
</script>

<template>
  <div>
    <HoverCard
      :open-delay="100"
      :close-delay="200"
    >
      <HoverCardTrigger as-child>
        <button
          class="focus-visible:ring-offset-background flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 shadow-md ring-2 ring-blue-500/30 transition-shadow duration-200 hover:shadow-lg focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <Wrench class="h-4 w-4 text-white" />
        </button>
      </HoverCardTrigger>

      <HoverCardContent
        side="left"
        align="start"
        :side-offset="8"
        class="w-72"
      >
        <div class="space-y-3">
          <Badge
            variant="info"
            class="text-[10px] uppercase"
          >
            {{ t('status.maintenance.badge.in-progress') }}
          </Badge>

          <div>
            <h4 class="text-sm leading-tight font-semibold">
              {{ maintenance.title }}
            </h4>
            <p
              v-if="maintenance.description"
              class="text-muted-foreground mt-1.5 text-xs leading-relaxed"
            >
              {{ maintenance.description }}
            </p>
          </div>

          <div
            v-if="hasTimeInfo"
            class="text-muted-foreground space-y-1.5 border-t pt-3 text-xs"
          >
            <div
              v-if="startDate"
              class="flex items-center gap-2"
            >
              <Calendar class="h-3 w-3" />
              <span>{{ t('status.maintenance.starts') }}: {{ formatDateTime(startDate) }}</span>
            </div>
            <div
              v-if="endDate"
              class="flex items-center gap-2"
            >
              <Clock class="h-3 w-3" />
              <span>{{ t('status.maintenance.ends') }}: {{ formatDateTime(endDate) }}</span>
            </div>
            <div
              v-if="duration"
              class="flex items-center gap-2"
            >
              <Timer class="h-3 w-3" />
              <span>{{ t('status.maintenance.duration') }}: {{ duration }}</span>
            </div>
          </div>

          <Button
            v-if="statusPageUrl"
            variant="outline"
            size="sm"
            class="w-full"
            as-child
          >
            <a
              :href="statusPageUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t('status.viewStatusPage') }}
              <ExternalLink class="ml-2 h-3 w-3" />
            </a>
          </Button>
        </div>
      </HoverCardContent>
    </HoverCard>
  </div>
</template>
