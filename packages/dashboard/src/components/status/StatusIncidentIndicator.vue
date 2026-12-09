<script setup lang="ts">
import type { Component } from 'vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { AlertTriangle, AlertCircle, Info, Megaphone } from 'lucide-vue-next';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import type { Incident, IncidentStyle } from '@/types/status.types';
import StatusPopover, { type StatusTone } from './StatusPopover.vue';

const props = defineProps<{
  incident: Incident;
}>();

const { t } = useI18n();

const styles: Record<IncidentStyle, { tone: StatusTone; icon: Component }> = {
  danger: { tone: 'danger', icon: AlertTriangle },
  warning: { tone: 'warning', icon: AlertCircle },
  info: { tone: 'info', icon: Info },
  primary: { tone: 'success', icon: Megaphone },
};

const style = computed(() => styles[props.incident.style] || styles.info);
</script>

<template>
  <StatusPopover
    :tone="style.tone"
    :icon="style.icon"
    :label="t(`status.incident.badge.${props.incident.style}`)"
    :title="props.incident.title"
    :description="props.incident.content"
  >
    <div class="text-muted-foreground space-y-1 border-t pt-3 text-xs">
      <p>{{ t('status.incident.created') }}: {{ formatRelativeTime(props.incident.createdAt) }}</p>
      <p v-if="props.incident.updatedAt">
        {{ t('status.incident.lastUpdate') }}: {{ formatRelativeTime(props.incident.updatedAt) }}
      </p>
    </div>
  </StatusPopover>
</template>
