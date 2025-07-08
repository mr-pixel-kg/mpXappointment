<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { useRoute } from "vue-router";
import FullCalendar from "@fullcalendar/vue3";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { CalendarOptions, EventClickArg } from "@fullcalendar/core";
import { AppointmentsService } from "@/services";

interface Attendee {
  name: string;
  email: string;
}

interface Appointment {
  id: string;
  startDateTime: string; // iso
  endDateTime: string;   // ISO string
  title: string;
  description: string;
  status: string;
  attendees: Attendee[];
  meta: any;
  createdAt: string;
  updatedAt: string;
}

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  extendedProps: {
    description: string;
    status: string;
    attendees: Attendee[];
  };
}

const route = useRoute();
const orgId = route.params.orgId as string;
const calendarId = route.params.calendarId as string;


const calendarEvents = ref<CalendarEvent[]>([]);
const loading = ref(true);

const eventInfo = reactive({
  visible: false,
  title: "",
  description: "",
  status: "",
  attendees: [] as Attendee[],
  start: null as Date | null,
  end: null as Date | null,
});

function mapToCalendarEvents(data: Appointment[]): CalendarEvent[] {
  return data.map((item) => ({
    id: item.id,
    title: item.title,
    start: item.startDateTime,
    end: item.endDateTime,
    extendedProps: {
      description: item.description,
      status: item.status,
      attendees: item.attendees,
    },
  }));
}

function handleEventClick(info: EventClickArg) {
  const event = info.event;
  if (eventInfo.visible && eventInfo.title === event.title) {
    eventInfo.visible = false;
    return;
  }
  eventInfo.title = event.title;
  eventInfo.description = event.extendedProps.description || "";
  eventInfo.status = event.extendedProps.status || "";
  eventInfo.attendees = event.extendedProps.attendees || [];
  eventInfo.start = event.start;
  eventInfo.end = event.end;
  eventInfo.visible = true;
}

const calendarOptions = reactive<CalendarOptions>({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: "timeGridWeek",
  events: calendarEvents.value,
  contentHeight: 1000,
  timeZone: "UTC",
  headerToolbar: {
    left: "prev,next today",
    center: "title",
    right: "dayGridMonth,timeGridWeek,timeGridDay",
  },
  eventTimeFormat: { hour: "2-digit", minute: "2-digit", hour12: false },
  editable: false,
  selectable: false,
  allDaySlot: false,
  nowIndicator: true,
  eventClick: handleEventClick,
});

onMounted(async () => {
  loading.value = true;
  try {
    const data = await AppointmentsService.fetchAppointments(orgId, calendarId);
    calendarEvents.value = mapToCalendarEvents(data);
    calendarOptions.events = calendarEvents.value;
  } catch (error) {
    console.error("Failed to fetch appointments:", error);
  } finally {
    loading.value = false;
  }
});
</script>


<template>
  <div>
    <FullCalendar :options="calendarOptions" />

    <div v-if="loading" class="p-4 text-center text-gray-500">
      Loading appointments...
    </div>

    <div v-if="!loading && calendarEvents.length === 0" class="p-4 text-center text-gray-600">
      No appointments available.
    </div>

    <transition name="fade">
      <div
        v-if="eventInfo.visible"
        class="mt-6 p-4 border rounded bg-gray-50 shadow-md max-w-lg mx-auto"
      >
        <h3 class="text-xl font-semibold mb-2">{{ eventInfo.title }}</h3>
        <p><strong>Description:</strong> {{ eventInfo.description || "No description" }}</p>
        <p><strong>Status:</strong> {{ eventInfo.status || "N/A" }}</p>
        <p>
          <strong>Attendees:</strong>
          <span v-if="eventInfo.attendees.length === 0">None</span>
          <ul v-else class="list-disc list-inside">
            <li v-for="attendee in eventInfo.attendees" :key="attendee.email">
              {{ attendee.name }} ({{ attendee.email }})
            </li>
          </ul>
        </p>
        <p class="mt-2">
          <strong>Start:</strong> {{ eventInfo.start?.toLocaleString() }}<br />
          <strong>End:</strong> {{ eventInfo.end?.toLocaleString() }}
        </p>
        <button
          class="mt-4 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          @click="eventInfo.visible = false"
        >
          Close
        </button>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
