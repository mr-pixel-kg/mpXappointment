<template>
  <div
    v-if="calendar"
    class="flex flex-col xl:flex-row w-full max-w-7xl mx-auto gap-6 md:gap-10"
  >
    <div class="w-full xl:w-1/2 flex flex-col">
      <div class="w-full overflow-x-auto rounded-md">
        <CalendarGeneralDetailsForm class="w-full" :calendar="calendar" />
      </div>
    </div>

    <div class="w-full xl:w-1/2 flex flex-col">
      <div class="w-full rounded-md">
        <CalendarAccessTable
          :calendar="calendar"
          @refresh-data="onRefreshData"
        />
      </div>
    </div>
  </div>

  <div
    v-else
    class="flex flex-col md:flex-row w-full max-w-7xl mx-auto gap-6 md:gap-10 justify-center"
  >
    <Skeleton class="w-full md:w-1/2 rounded-md h-60 md:h-240" />
    <Skeleton class="w-full md:w-1/2 rounded-md h-60 md:h-240" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";

import CalendarService, { Calendar } from "@/services/calendar.service.ts";
import CalendarAccessTable from "@/components/modules/calendar/details/access/CalendarAccessTable.vue";
import CalendarGeneralDetailsForm from "@/components/modules/calendar/details/CalendarGeneralDetailsForm.vue";
import { Skeleton } from "@/components/ui/skeleton";

const route = useRoute();
const calendarId = route.params.calendarId as string;
const orgId = route.params.orgId as string;

const calendar = ref<Calendar | null>(null);

const fetchCalendar = async () => {
  try {
    calendar.value = await CalendarService.getById(orgId, calendarId);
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
