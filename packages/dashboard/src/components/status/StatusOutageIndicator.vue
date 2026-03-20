<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ServerOff, Clock, ExternalLink, Wrench } from 'lucide-vue-next';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStatus } from '@/composables/useStatus';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

const { t } = useI18n();
const { downMonitors, maintenanceMonitors } = useStatus();

const statusPageUrl = computed(() => import.meta.env.DASHBOARD_STATUS_URL || null);

const isMaintenanceOnly = computed(
  () => downMonitors.value.length === 0 && maintenanceMonitors.value.length > 0,
);
const isMajorOutage = computed(() => downMonitors.value.length >= 2);

const config = computed(() => {
  if (isMaintenanceOnly.value) {
    return { bg: 'bg-blue-500', ring: 'ring-blue-500/30' };
  }
  if (isMajorOutage.value) {
    return { bg: 'bg-red-500', ring: 'ring-red-500/30' };
  }
  return { bg: 'bg-orange-500', ring: 'ring-orange-500/30' };
});

const severityLabel = computed(() => {
  if (isMaintenanceOnly.value) {
    return t('status.maintenance.badge.in-progress');
  }
  return isMajorOutage.value ? t('status.outage.major') : t('status.outage.partial');
});

const badgeVariant = computed(() => {
  if (isMaintenanceOnly.value) {
    return 'info';
  }
  return isMajorOutage.value ? 'destructive' : 'warning';
});

const totalAffected = computed(() => downMonitors.value.length + maintenanceMonitors.value.length);
</script>

<template>
  <div>
    <HoverCard
      :open-delay="100"
      :close-delay="200"
    >
      <HoverCardTrigger as-child>
        <button
          class="focus-visible:ring-offset-background flex h-10 w-10 items-center justify-center rounded-full shadow-md ring-2 transition-shadow duration-200 hover:shadow-lg focus-visible:ring-offset-2 focus-visible:outline-none"
          :class="[config.bg, config.ring]"
        >
          <ServerOff class="h-4 w-4 text-white" />
        </button>
      </HoverCardTrigger>

      <HoverCardContent
        side="left"
        align="start"
        :side-offset="8"
        class="w-72"
      >
        <div class="space-y-3">
          <div class="flex items-start justify-between gap-2">
            <Badge
              :variant="badgeVariant"
              class="text-[10px] uppercase"
            >
              {{ severityLabel }}
            </Badge>
            <span class="text-muted-foreground text-xs">
              {{ t('status.outage.servicesAffected', { count: totalAffected }) }}
            </span>
          </div>

          <div
            v-if="downMonitors.length > 0"
            class="space-y-2"
          >
            <div
              v-for="monitor in downMonitors"
              :key="monitor.id"
              class="rounded-md border p-2"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    :class="config.bg"
                  />
                  <span class="text-sm font-medium">{{ monitor.name }}</span>
                </div>
                <span
                  v-if="monitor.responseTime"
                  class="text-muted-foreground text-xs tabular-nums"
                >
                  {{ monitor.responseTime }}{{ t('status.ms') }}
                </span>
              </div>
              <div
                v-if="monitor.lastCheck"
                class="text-muted-foreground mt-1 flex items-center gap-1 text-[11px]"
              >
                <Clock class="h-2.5 w-2.5" />
                <span>{{ t('status.outage.lastChecked') }}:
                  {{ formatRelativeTime(monitor.lastCheck) }}</span>
              </div>
            </div>
          </div>

          <div
            v-if="maintenanceMonitors.length > 0"
            class="space-y-2"
          >
            <div
              v-for="monitor in maintenanceMonitors"
              :key="monitor.id"
              class="rounded-md border p-2"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <Wrench class="h-3 w-3 text-blue-500" />
                  <span class="text-sm font-medium">{{ monitor.name }}</span>
                </div>
                <Badge
                  variant="info"
                  class="text-[10px]"
                >
                  {{ t('status.maintenance.badge.in-progress') }}
                </Badge>
              </div>
              <div
                v-if="monitor.lastCheck"
                class="text-muted-foreground mt-1 flex items-center gap-1 text-[11px]"
              >
                <Clock class="h-2.5 w-2.5" />
                <span>{{ t('status.outage.lastChecked') }}:
                  {{ formatRelativeTime(monitor.lastCheck) }}</span>
              </div>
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
