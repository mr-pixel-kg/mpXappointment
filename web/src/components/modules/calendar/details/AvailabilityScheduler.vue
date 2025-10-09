<script lang="ts" setup>
import { ref, onMounted, watch, computed } from "vue";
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

import { useAuthStore } from "@/stores/auth.store";
import { ContributorRole } from "@/services/contributor.service";
import CalendarService, { Calendar } from "@/services/calendar.service";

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

function isMobile(): boolean {
  return window.innerWidth <= 768;
}

const loading = ref(true);
const loadingEvents = ref(false);

const showDeleteDialog = ref(false);
const eventToDelete = ref<null | EventClickArg["event"]>(null);

import TimeSegmentsService, {
  TimeSegment,
} from "@/services/time-segment.service.ts";
import ConfirmDialogDelete from "@/components/common/ConfirmDialogDelete.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

const route = useRoute();
const authStore = useAuthStore();
const calendarId = route.params.calendarId as string;
const calendar = ref<Calendar | null>(null);

const calendarRef = ref<InstanceType<typeof FullCalendar> | null>(null);

const currentUserRole = computed(() => {
  if (!calendar.value || !authStore.user) return null;
  const contributor = calendar.value.contributors?.find(
    (c) => c.membership?.user?.id === authStore.user?.id,
  );
  return contributor?.role ?? null;
});

const canEditSchedule = computed(() => {
  const role = currentUserRole.value;
  return role === ContributorRole.CREATOR || role === ContributorRole.MANAGER;
});

const eventToSegment = (event: any): TimeSegment => {
  const startDate = new Date(event.start);
  const endDate = new Date(event.end ?? event.start);

  const day = startDate
    .toLocaleDateString("en-US", { weekday: "short" })
    .toUpperCase()
    .slice(0, 2);
  const startTime = startDate.toISOString().split("T")[1].split(".")[0];
  const endTime = endDate.toISOString().split("T")[1].split(".")[0];

  return {
    rrule: `FREQ=WEEKLY;BYDAY=${day}`,
    startTime,
    endTime,
    availabilityType: event.title,
  };
};
const createUtcDate = (dateStr: string, timeStr: string) => {
  const [hours, minutes, seconds] = timeStr.split(":").map(Number);
  const date = new Date(dateStr);

  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      hours,
      minutes,
      seconds || 0,
    ),
  );
};
const loadEvents = async () => {
  try {
    const segments = await TimeSegmentsService.list(calendarId);

    const calendarApi = calendarRef.value?.getApi();
    if (!calendarApi) {
      console.warn("Calendar API not available yet");
      return;
    }

    calendarApi.removeAllEvents();
    segments.forEach((segment: TimeSegment) => {
      const days = extractWeekdaysFromRRule(segment.rrule);

      days.forEach((day) => {
        const nextDate = getWeekdayDateThisWeek(day);

        const start = createUtcDate(nextDate, segment.startTime);
        const end = createUtcDate(nextDate, segment.endTime);
        calendarApi.addEvent({
          title: segment.availabilityType || "Available",
          start,
          end,
        });
      });
    });
  } catch (error) {
    console.error("Failed to load segments:", error);
    toast.error("Could not load availability slots.");
  }
};

const getWeekdayDateThisWeek = (weekday: string) => {
  const weekdayMap: Record<string, number> = {
    SU: 0,
    MO: 1,
    TU: 2,
    WE: 3,
    TH: 4,
    FR: 5,
    SA: 6,
  };

  const today = new Date();
  const targetDay = weekdayMap[weekday];

  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());

  const result = new Date(startOfWeek);
  result.setDate(startOfWeek.getDate() + targetDay);

  return result.toISOString().split("T")[0];
};

const extractWeekdaysFromRRule = (rrule: string): string[] => {
  const match = rrule.match(/BYDAY=([A-Z,]+)/);
  return match ? match[1].split(",") : [];
};

const handleSave = async () => {
  try {
    const calendarApi = calendarRef.value?.getApi();
    if (!calendarApi) return;

    const segments: TimeSegment[] = calendarApi.getEvents().map(eventToSegment);

    loading.value = true;
    const updatedSegments = await TimeSegmentsService.bulkUpdate(
      calendarId,
      segments,
    );
    loading.value = false;

    calendarApi.removeAllEvents();

    updatedSegments.forEach((segment: TimeSegment) => {
      const days = extractWeekdaysFromRRule(segment.rrule);
      days.forEach((day) => {
        const nextDate = getWeekdayDateThisWeek(day);
        const start = createUtcDate(nextDate, segment.startTime);
        const end = createUtcDate(nextDate, segment.endTime);
        calendarApi.addEvent({
          title: segment.availabilityType || "Available",
          start,
          end,
        });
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

  const startDate = new Date(selectInfo.startStr);
  const endDate = new Date(selectInfo.endStr);

  calendar.addEvent({
    title: "Available",
    start: startDate,
    end: endDate,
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

const calendarOptions = computed<CalendarOptions>(() => ({
  plugins: [timeGridPlugin, interactionPlugin],
  initialView: "timeGridWeek",
  slotDuration: "00:15:00",
  editable: canEditSchedule.value,
  selectable: canEditSchedule.value,
  selectMirror: true,
  contentHeight: 1000,
  timeZone: "local",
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
}));

// Watch for calendar ref to become available, then load events
watch(calendarRef, async (newRef) => {
  if (newRef && !loadingEvents.value) {
    loadingEvents.value = true;
    await loadEvents();
    loadingEvents.value = false;
  }
});

onMounted(async () => {
  // Mobile warning
  if (isMobile()) {
    toast.warning(
      "Schedule setup is recommended on desktop for best experience.",
    );
  }

  // Load stored time preferences
  const storedMin = localStorage.getItem(STORAGE_KEY_MIN);
  const storedMax = localStorage.getItem(STORAGE_KEY_MAX);
  if (storedMin) minTime.value = storedMin;
  if (storedMax) maxTime.value = storedMax;

  // Load calendar data
  try {
    calendar.value = await CalendarService.getById(
      route.params.orgId as string,
      calendarId,
    );
  } catch (error) {
    console.error("Failed to load calendar:", error);
  }

  // Mark initial loading as complete
  loading.value = false;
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
          <Input
            v-model="minTime"
            type="time"
            :disabled="loading || !canEditSchedule"
          />
        </div>
        <div class="flex flex-col gap-1">
          <Label class="font-medium">End Time:</Label>
          <Input
            v-model="maxTime"
            type="time"
            :disabled="loading || !canEditSchedule"
          />
        </div>
      </div>

      <Button
        class="px-5 py-2 transition"
        :disabled="loading || !canEditSchedule"
        @click="handleSave"
      >
        <Loader2 v-if="loading" class="w-4 h-4 mr-2 animate-spin" />
        Save Changes
      </Button>
    </div>

    <main
      class="flex-grow bg-white overflow-auto"
      :class="{ 'opacity-60 pointer-events-none': !canEditSchedule }"
    >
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
