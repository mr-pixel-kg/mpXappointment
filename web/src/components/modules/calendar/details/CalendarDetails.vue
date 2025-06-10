<template>
  <div
    v-if="calendar"
    class="flex w-full max-w-7xl mx-auto gap-10 flex-row h-240"
  >
    <div class="w-1/2 flex flex-col">
      <div class="w-full overflow-x-auto rounded-md">
        <CalendarGeneralDetailsForm class="w-full" :calendar="calendar" />
      </div>
    </div>

    <div class="w-1/2 flex flex-col">
      <div class="w-full overflow-x-auto rounded-md">
        <CalendarAccessTable
          :calendar="calendar"
          @refresh-data="onRefreshData"
        />
      </div>
    </div>
  </div>


  <div
    v-else
    class="flex w-full max-w-7xl mx-auto gap-10 flex-row h-240 justify-center"
  >
    <Skeleton class="h-full w-1/2 rounded-md" />
    <Skeleton class="h-full w-1/2 rounded-md" />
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
