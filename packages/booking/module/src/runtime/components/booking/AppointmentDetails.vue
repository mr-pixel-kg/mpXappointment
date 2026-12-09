<script setup lang="ts">
import { computed } from 'vue';
import { Calendar, Clock, Users } from 'lucide-vue-next';
import { AppointmentTimeKind, useFormatters, useI18n } from '#imports';

const props = defineProps<{
  calendarName: string;
  start: Date | string;
  end: Date | string;
  timeKind?: AppointmentTimeKind;
  startDate?: string | null;
  endDate?: string | null;
  participants?: string[] | null;
}>();

const { t } = useI18n();
const { formatDate, formatTime, formatAllDayRange } = useFormatters();

const allDay = computed(() =>
  props.timeKind === AppointmentTimeKind.ALL_DAY && props.startDate && props.endDate
    ? { startDate: props.startDate, endDate: props.endDate }
    : null,
);

const dateLabel = computed(() =>
  allDay.value
    ? formatAllDayRange(allDay.value.startDate, allDay.value.endDate)
    : formatDate(props.start),
);

const timeLabel = computed(() =>
  allDay.value
    ? t('publicBooking.appointment.allDay')
    : `${formatTime(props.start)} - ${formatTime(props.end)}`,
);
</script>

<template>
  <div class="space-y-3 rounded-lg border p-4">
    <div class="flex items-center gap-2">
      <Calendar class="text-muted-foreground h-4 w-4" />
      <span class="font-medium">{{ calendarName }}</span>
    </div>
    <div class="flex items-center gap-2">
      <Clock class="text-muted-foreground h-4 w-4" />
      <div class="text-sm">
        <div>{{ dateLabel }}</div>
        <div class="text-muted-foreground">{{ timeLabel }}</div>
      </div>
    </div>
    <div v-if="participants?.length" class="flex items-start gap-2">
      <Users class="text-muted-foreground mt-0.5 h-4 w-4" />
      <div class="text-sm">
        <div class="text-muted-foreground">{{ t('publicBooking.group.participants') }}</div>
        <ul>
          <li v-for="(name, index) in participants" :key="`${index}-${name}`">{{ name }}</li>
        </ul>
      </div>
    </div>
  </div>
</template>
