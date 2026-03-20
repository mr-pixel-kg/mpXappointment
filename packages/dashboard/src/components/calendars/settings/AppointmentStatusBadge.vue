<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Badge } from '@/components/ui/badge';
import { AppointmentStatus } from '@/types';

const props = defineProps<{
  status: AppointmentStatus;
}>();

const { t } = useI18n();

const statusConfig = computed(() => {
  switch (props.status) {
    case AppointmentStatus.PENDING:
      return {
        label: t('calendars.settings.appointments.status.pending'),
        class: 'border-yellow-500/50 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300',
      };
    case AppointmentStatus.CONFIRMED:
      return {
        label: t('calendars.settings.appointments.status.confirmed'),
        class: 'border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-300',
      };
    case AppointmentStatus.CANCELLED:
      return {
        label: t('calendars.settings.appointments.status.cancelled'),
        class: 'border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400',
      };
    default:
      return {
        label: props.status,
        class: 'border-muted-foreground/50 bg-muted/50 text-muted-foreground',
      };
  }
});
</script>

<template>
  <Badge
    variant="outline"
    :class="statusConfig.class"
  >
    {{ statusConfig.label }}
  </Badge>
</template>
