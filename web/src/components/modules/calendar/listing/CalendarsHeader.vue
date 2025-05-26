<script setup lang="ts">
import { computed } from "vue";
import { Plus } from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import { CalendarService } from "@/services";

interface Props {
  calendars: CalendarService.Calendar[];
  authStore: any;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  createCalendar: [];
}>();

const calendarStats = computed(() => {
  const isOwned = (c: CalendarService.Calendar) =>
    c.createdBy?.user?.id === props.authStore.user?.id;

  return {
    total: props.calendars.length,
    owned: props.calendars.filter(isOwned).length,
    shared: props.calendars.filter((c) => !isOwned(c)).length,
    publicCalendars: props.calendars.filter((c) => c.isPublic).length,
  };
});
</script>

<template>
  <header class="flex items-center justify-between mb-4">
    <div>
      <h1 class="text-4xl font-bold mb-2">Your Calendars</h1>
      <p class="text-muted-foreground">
        Manage and access all your calendars in one place
      </p>
    </div>

    <div class="flex items-center gap-6">
      <div class="flex gap-6 text-sm">
        <div class="text-center">
          <div class="text-2xl font-bold">{{ calendarStats.total }}</div>
          <div class="text-muted-foreground">Total</div>
        </div>
        <div class="text-center">
          <div class="text-2xl font-bold text-blue-600">
            {{ calendarStats.owned }}
          </div>
          <div class="text-muted-foreground">Owned</div>
        </div>
        <div class="text-center">
          <div class="text-2xl font-bold text-green-600">
            {{ calendarStats.publicCalendars }}
          </div>
          <div class="text-muted-foreground">Public</div>
        </div>
      </div>

      <Button class="flex items-center gap-2" @click="emit('createCalendar')">
        <Plus class="h-4 w-4" />
        Create Calendar
      </Button>
    </div>
  </header>
</template>
