<script lang="ts" setup>
import { ref, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import FullCalendar from "@fullcalendar/vue3";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";
import {
  CalendarOptions,
  DateSelectArg,
  EventClickArg,
} from "@fullcalendar/core";

const STORAGE_KEY_MIN = "availabilityMinTime";
const STORAGE_KEY_MAX = "availabilityMaxTime";

const minTime = ref("08:00:00");
const maxTime = ref("17:00:00");

watch(minTime, (newVal) => {
  localStorage.setItem(STORAGE_KEY_MIN, newVal);
});
watch(maxTime, (newVal) => {
  localStorage.setItem(STORAGE_KEY_MAX, newVal);
});
onMounted(() => {
  const storedMin = localStorage.getItem(STORAGE_KEY_MIN);
  const storedMax = localStorage.getItem(STORAGE_KEY_MAX);
  if (storedMin) minTime.value = storedMin;
  if (storedMax) maxTime.value = storedMax;

  loadEvents();
});

const loading = ref(false);

const showDeleteDialog = ref(false);
const eventToDelete = ref<null | EventClickArg["event"]>(null);

import { TimeSegmentsService } from "@/services";
import ConfirmDialogDelete from "@/components/common/ConfirmDialogDelete.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

const route = useRoute();
const orgId = route.params.orgId as string;
const calendarId = route.params.calendarId as string;

const calendarRef = ref<InstanceType<typeof FullCalendar> | null>(null);

const eventToSegment = (event: any) => ({
  startDateTime: event.start.toISOString(),
  endDateTime: event.end?.toISOString() || event.start.toISOString(),
  recurrence: "FREQ=WEEKLY",
});

const loadEvents = async () => {
  try {
    loading.value = true;

    const segments = await TimeSegmentsService.fetchTimeSegments(
      orgId,
      calendarId,
    );
    loading.value = false;

    const calendarApi = calendarRef.value?.getApi();
    if (!calendarApi) return;

    calendarApi.removeAllEvents();

    segments.forEach((segment: any) => {
      calendarApi.addEvent({
        title: "Available",
        start: segment.startDateTime,
        end: segment.endDateTime,
      });
    });
  } catch (error) {
    console.error("Failed to load segments:", error);
    toast.error("Could not load availability slots.");
  }
};

const handleSave = async () => {
  try {
    let calendarApi = calendarRef.value?.getApi();

    if (!calendarApi) return;

    const segments = calendarApi.getEvents().map(eventToSegment);
    loading.value = true;

    const updatedSegments = await TimeSegmentsService.replaceAllTimeSegments(
      orgId,
      calendarId,
      segments,
    );
    loading.value = false;

    calendarApi = calendarRef.value?.getApi();

    if (!calendarApi) return;

    calendarApi.removeAllEvents();

    updatedSegments.forEach((segment: any) => {
      calendarApi.addEvent({
        title: "Available",
        start: segment.startDateTime,
        end: segment.endDateTime,
      });
    });

    toast.success("Availability saved successfully!");
  } catch (error) {
    console.error("Failed to save:", error);
    toast.error("Failed to save availability.");
  }
};

const handleDateSelect = (selectInfo: DateSelectArg) => {
  const calendar = selectInfo.view.calendar;
  calendar.unselect();

  calendar.addEvent({
    title: "Available",
    start: selectInfo.startStr,
    end: selectInfo.endStr,
  });
};

const handleEventClick = (clickInfo: EventClickArg) => {
  eventToDelete.value = clickInfo.event;
  showDeleteDialog.value = true;
};
const confirmDelete = () => {
  if (eventToDelete.value) {
    eventToDelete.value.remove();
    toast.success("Availability slot deleted.");
    eventToDelete.value = null;
  }
  showDeleteDialog.value = false;
};

const cancelDelete = () => {
  eventToDelete.value = null;
  showDeleteDialog.value = false;
};

const calendarOptions = ref<CalendarOptions>({
  plugins: [timeGridPlugin, interactionPlugin],
  initialView: "timeGridWeek",
  slotDuration: "00:15:00",
  editable: true,
  selectable: true,
  selectMirror: true,
  contentHeight: 1000,
  timeZone: "UTC",
  height: 1000,
  expandRows: true,
  weekends: true,
  allDaySlot: false,
  headerToolbar: false,
  selectOverlap: false,
  eventOverlap: false,
  slotMinTime: minTime.value,
  slotMaxTime: maxTime.value,
  select: handleDateSelect,
  eventClick: handleEventClick,
  eventTimeFormat: {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  },
  views: {
    timeGridWeek: {
      slotLabelFormat: {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
      },
    },
  },
});

watch([minTime, maxTime], ([min, max]) => {
  calendarOptions.value.slotMinTime = min;
  calendarOptions.value.slotMaxTime = max;
});

onMounted(() => {
  loadEvents();
});
</script>

<template>
  <div class="flex flex-col gap-6 font-sans p-4">
    <div
      class="flex flex-wrap items-end justify-between gap-4 max-w-6xl mx-auto w-full"
    >
      <div class="flex gap-4 flex-wrap">
        <div class="flex flex-col gap-1">
          <Label class="font-medium">Start Time:</Label>
          <Input v-model="minTime" type="time" :disabled="loading" />
        </div>
        <div class="flex flex-col gap-1">
          <Label class="font-medium">End Time:</Label>
          <Input v-model="maxTime" type="time" :disabled="loading" />
        </div>
      </div>

      <Button
        class="px-5 py-2 transition"
        :disabled="loading"
        @click="handleSave"
      >
        <Loader2 v-if="loading" class="w-4 h-4 mr-2 animate-spin" />
        Save Changes
      </Button>
    </div>

    <main class="flex-grow bg-white overflow-auto">
      <Skeleton v-if="loading" class="max-w-6xl w-full h-[1000px] mx-auto" />

      <KeepAlive>
        <component
          :is="FullCalendar"
          v-if="!loading"
          ref="calendarRef"
          key="fullcalendar"
          :options="calendarOptions"
          class="max-w-6xl mx-auto"
        >
          <template #eventContent="{ timeText }">
            <div class="text-sm font-semibold">
              {{ timeText }}
            </div>
          </template>
        </component>
      </KeepAlive>
    </main>
  </div>

  <ConfirmDialogDelete
    v-model:open="showDeleteDialog"
    @confirm="confirmDelete"
    @cancel="cancelDelete"
  />
</template>

<style>
.fc-day-today {
  background-color: transparent !important;
}
</style>
