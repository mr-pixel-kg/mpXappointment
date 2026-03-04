<script setup lang="ts">
import { Calendar, Clock } from 'lucide-vue-next';
import { useFormatters } from '../../composables/useFormatters';

defineProps<{
  calendarName: string;
  start: Date | string;
  end: Date | string;
}>();

const { formatDate, formatTime } = useFormatters();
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
        <div>{{ formatDate(start) }}</div>
        <div class="text-muted-foreground">{{ formatTime(start) }} - {{ formatTime(end) }}</div>
      </div>
    </div>
  </div>
</template>
