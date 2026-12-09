<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Wrench } from 'lucide-vue-next';
import type { Maintenance } from '@/types/status.types';
import StatusPopover from './StatusPopover.vue';

const props = defineProps<{
  maintenance: Maintenance;
}>();

const { t, locale } = useI18n();

function parseDate(dateValue: string | null | undefined): Date | null {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  return isNaN(date.getTime()) ? null : date;
}

const startDate = computed(() => parseDate(props.maintenance.startDate));
const endDate = computed(() => parseDate(props.maintenance.endDate));
const hasTimeInfo = computed(() => startDate.value !== null || endDate.value !== null);

function formatDateTime(date: Date): string {
  return date.toLocaleString(locale.value, {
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
  <StatusPopover
    tone="info"
    :icon="Wrench"
    :label="t('status.maintenance.badge.in-progress')"
    :title="props.maintenance.title"
    :description="props.maintenance.description"
  >
    <div
      v-if="hasTimeInfo"
      class="text-muted-foreground space-y-1 border-t pt-3 text-xs"
    >
      <p v-if="startDate">
        {{ t('status.maintenance.starts') }}: {{ formatDateTime(startDate) }}
      </p>
      <p v-if="endDate">
        {{ t('status.maintenance.ends') }}: {{ formatDateTime(endDate) }}
      </p>
      <p v-if="duration">
        {{ t('status.maintenance.duration') }}: {{ duration }}
      </p>
    </div>
  </StatusPopover>
</template>
