<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import FullCalendar from "@fullcalendar/vue3";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import multiMonthPlugin from "@fullcalendar/multimonth";
import { CalendarOptions, EventClickArg } from "@fullcalendar/core";
import { Calendar } from "lucide-vue-next";
import AppointmentService, {
  Appointment,
  CalendarEvent,
  extractAttendeesFromFormSubmission,
  generateAppointmentTitle,
  generateAppointmentDescription,
  EventInfo,
  statusColors,
  StatusType,
} from "@/services/appointment.service.ts";
import AppointmentsHeader from "@/components/modules/calendar/details/appointments/AppointmentsHeader.vue";
import EventDetailsDisplay from "@/components/modules/calendar/details/appointments/EventDetailsDisplay.vue";

const route = useRoute();
const router = useRouter();
const calendarId = route.params.calendarId as string;

const calendarEvents = ref<CalendarEvent[]>([]);
const loading = ref(true);
const dropdownPosition = ref<{ x: number; y: number } | null>(null);
const currentView = ref("dayGridMonth");
const calendarRef = ref();

const eventInfo = ref<EventInfo | null>(null);

const currentTitle = ref("");

function mapToCalendarEvents(data: Appointment[]): CalendarEvent[] {
  return data.map((item) => ({
    id: item.id,
    title: generateAppointmentTitle(item),
    start: item.start,
    end: item.end,
    backgroundColor: getStatusColor(item.status),
    borderColor: getStatusColor(item.status),
    textColor: "#ffffff",
    extendedProps: {
      description: generateAppointmentDescription(item),
      status: item.status,
      attendees: extractAttendeesFromFormSubmission(item),
      appointment: item,
    },
  }));
}

function getStatusColor(status: string): string {
  const key = (status?.toLowerCase() as StatusType) || "default";
  return statusColors[key] || statusColors.default;
}

function handleEventClick(info: EventClickArg) {
  const event = info.event;
  const rect = info.el.getBoundingClientRect();

  eventInfo.value = {
    title: event.title,
    description: event.extendedProps.description || "",
    status: event.extendedProps.status || "",
    attendees: event.extendedProps.attendees || [],
    start: event.start,
    end: event.end,
    appointment: event.extendedProps.appointment,
  };

  dropdownPosition.value = {
    x: rect.left + rect.width / 2,
    y: rect.bottom + 10,
  };
}

function changeView(view: string) {
  const calendarApi = calendarRef.value?.getApi();
  if (!calendarApi) return;

  calendarApi.changeView(view);
  currentView.value = view;
}

function navigateCalendar(direction: "prev" | "next" | "today") {
  const calendarApi = calendarRef.value?.getApi();
  if (calendarApi) {
    calendarApi[direction]();
  }
}

function handleClose() {
  eventInfo.value = null;
  dropdownPosition.value = null;
}

async function handleCancelled() {
  handleClose();

  try {
    const data = await AppointmentService.list(calendarId);
    calendarEvents.value = mapToCalendarEvents(data.data);
    calendarOptions.events = calendarEvents.value;
  } catch (error) {
    console.error("fail to fetch appointments:", error);
  }
}
function handleDateClick(info: { dateStr: string }) {
  const calendarApi = calendarRef.value?.getApi();
  if (calendarApi && currentView.value === "dayGridMonth") {
    calendarApi.changeView("timeGridWeek", info.dateStr);
    currentView.value = "timeGridWeek";
  } else if (calendarApi && currentView.value === "multiMonthYear") {
    calendarApi.changeView("timeGridWeek", info.dateStr);
    currentView.value = "timeGridWeek";
  }
}

const calendarOptions = reactive<CalendarOptions>({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin, multiMonthPlugin],
  initialView: "dayGridMonth",
  events: calendarEvents.value,
  height: "auto",
  timeZone: "UTC",
  headerToolbar: false,
  eventTimeFormat: { hour: "2-digit", minute: "2-digit", hour12: false },
  editable: false,
  selectable: true,
  allDaySlot: false,
  nowIndicator: true,
  eventClick: handleEventClick,
  dateClick: handleDateClick,
  dayMaxEvents: 3,
  moreLinkClick: "popover",
  eventDisplay: "block",
  displayEventTime: true,
  eventClassNames: "cursor-pointer",
  multiMonthMaxColumns: 2,
  views: {
    multiMonthYear: {
      type: "multiMonth",
      duration: { months: 12 },
    },
  },
});
calendarOptions.datesSet = () => {
  currentTitle.value = calendarRef.value?.getApi()?.view?.title || "";
};
onMounted(async () => {
  try {
    const data = await AppointmentService.list(calendarId);
    calendarEvents.value = mapToCalendarEvents(data.data);
    calendarOptions.events = calendarEvents.value;

    const appointmentId = route.query.appointmentId as string | undefined;
    if (appointmentId) {
      const targetAppointment = data.data.find(
        (apt) => apt.id === appointmentId,
      );
      if (targetAppointment) {
        eventInfo.value = {
          title: generateAppointmentTitle(targetAppointment),
          description: generateAppointmentDescription(targetAppointment),
          status: targetAppointment.status,
          attendees: extractAttendeesFromFormSubmission(targetAppointment),
          start: new Date(targetAppointment.start),
          end: new Date(targetAppointment.end),
          appointment: targetAppointment,
        };

        dropdownPosition.value = {
          x: window.innerWidth / 2,
          y: window.innerHeight / 3,
        };
      }

      const { appointmentId: _, ...queryWithoutAppointmentId } = route.query;
      if (Object.keys(queryWithoutAppointmentId).length > 0) {
        await router.replace({ query: queryWithoutAppointmentId });
      } else {
        await router.replace({ query: undefined });
      }
    }
  } catch (error) {
    console.error("fail to fetch appointments:", error);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="w-full max-w-7xl mx-auto p-6 space-y-6">
    <AppointmentsHeader
      :current-title="currentTitle"
      :current-view="currentView"
      @change-view="changeView"
      @navigate="navigateCalendar"
    />

    <div class="relative">
      <FullCalendar
        ref="calendarRef"
        :options="calendarOptions"
        class="overflow-hidden"
      />

      <div
        v-if="loading"
        class="absolute inset-0 bg-white/80 flex items-center justify-center"
      >
        <div class="text-center space-y-4">
          <div
            class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"
          ></div>
          <p class="text-gray-600">Loading appointments...</p>
        </div>
      </div>

      <div
        v-if="!loading && calendarEvents.length === 0"
        class="text-center py-12"
      >
        <Calendar class="w-16 h-16 mx-auto mb-4 text-gray-300" />
        <p class="text-lg font-medium text-gray-500">
          No appointments available
        </p>
      </div>
    </div>

    <EventDetailsDisplay
      :event="eventInfo"
      :position="dropdownPosition"
      @cancelled="handleCancelled"
      @close="handleClose"
    />
  </div>
</template>

<style scoped>
:deep(.fc-theme-standard td) {
  border: 1px solid #e5e7eb;
}

:deep(.fc-theme-standard th) {
  border: 1px solid #e5e7eb;
  background-color: #f9fafb;
  font-weight: 600;
}

:deep(.fc-event) {
  border-radius: 4px;
  padding: 2px 4px;
  font-size: 0.75rem;
  font-weight: 500;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

:deep(.fc-day-today) {
  background-color: #fef3c7 !important;
}

:deep(.fc-button) {
  background-color: #3b82f6;
  border-color: #3b82f6;
  color: white;
  font-weight: 500;
}

:deep(.fc-button:disabled) {
  background-color: #9ca3af;
  border-color: #9ca3af;
}

:deep(.fc-multimonth-month) {
  padding: 10px !important;
}

:deep(.fc-more-link) {
  color: #3b82f6;
  font-weight: 500;
}

:deep(.fc-multimonth-header) {
  background-color: #f3f4f6;
}
</style>
