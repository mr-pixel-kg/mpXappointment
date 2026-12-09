<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ServerOff } from 'lucide-vue-next';
import { useStatus } from '@/composables/useStatus';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import StatusPopover, { type StatusTone } from './StatusPopover.vue';

const { t } = useI18n();
const { downMonitors, maintenanceMonitors } = useStatus();

const isMaintenanceOnly = computed(
  () => downMonitors.value.length === 0 && maintenanceMonitors.value.length > 0,
);
const isMajorOutage = computed(() => downMonitors.value.length >= 2);

const tone = computed<StatusTone>(() => {
  if (isMaintenanceOnly.value) return 'info';
  return isMajorOutage.value ? 'danger' : 'warning';
});

const label = computed(() => {
  if (isMaintenanceOnly.value) return t('status.maintenance.badge.in-progress');
  return isMajorOutage.value ? t('status.outage.major') : t('status.outage.partial');
});

const monitors = computed(() => [
  ...downMonitors.value.map((monitor) => ({ ...monitor, maintenance: false })),
  ...maintenanceMonitors.value.map((monitor) => ({ ...monitor, maintenance: true })),
]);
</script>

<template>
  <StatusPopover
    :tone="tone"
    :icon="ServerOff"
    :label="label"
  >
    <template #aside>
      <span class="text-muted-foreground text-xs">
        {{ t('status.outage.servicesAffected', { count: monitors.length }) }}
      </span>
    </template>

    <ul class="divide-y rounded-md border">
      <li
        v-for="monitor in monitors"
        :key="monitor.id"
        class="space-y-0.5 p-2"
      >
        <div class="flex items-center justify-between gap-2 text-sm">
          <span class="font-medium">{{ monitor.name }}</span>
          <span
            v-if="monitor.maintenance"
            class="text-muted-foreground text-xs"
          >
            {{ t('status.maintenance.badge.in-progress') }}
          </span>
          <span
            v-else-if="monitor.responseTime"
            class="text-muted-foreground text-xs tabular-nums"
          >
            {{ monitor.responseTime }}{{ t('status.ms') }}
          </span>
        </div>
        <p
          v-if="monitor.lastCheck"
          class="text-muted-foreground text-xs"
        >
          {{ t('status.outage.lastChecked') }}: {{ formatRelativeTime(monitor.lastCheck) }}
        </p>
      </li>
    </ul>
  </StatusPopover>
</template>
