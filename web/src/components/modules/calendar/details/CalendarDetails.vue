<template>
  <div
    v-if="calendar"
    class="flex h-240 w-full gap-10 mx-auto max-w-7xl flex-row"
  >
    <CalendarGeneralDetailsForm :calendar="calendar" />
    <CalendarAccessTable
      v-if="calendar"
      :calendar="calendar"
      @refresh-data="onRefreshData"
    />
  </div>
  <div
    v-else
    class="flex w-full h-240 gap-10 mx-auto max-w-7xl justify-center flex-row"
  >
    <Skeleton class="h-full w-full" />
    <Skeleton class="h-full w-full" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";

import { CalendarService } from "@/services";
import CalendarAccessTable from "@/components/modules/calendar/details/access/CalendarAccessTable.vue";
import CalendarGeneralDetailsForm from "@/components/modules/calendar/details/CalendarGeneralDetailsForm.vue";
import { Skeleton } from "@/components/ui/skeleton";

const route = useRoute();
const calendarId = route.params.calendarId as string;
const orgId = route.params.orgId as string;

const calendar = ref<CalendarService.Calendar | null>(null);

const fetchCalendar = async () => {
  try {
    calendar.value = await CalendarService.fetchCalendarById(orgId, calendarId);
  } catch {
    toast.error("Failed to load calendar details");
  }
};

const onRefreshData = () => {
  calendar.value = null;
  fetchCalendar();
};
onMounted(fetchCalendar);

watch(() => [orgId, calendarId], fetchCalendar);
</script>
