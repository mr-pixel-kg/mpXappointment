<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMediaQuery } from '@vueuse/core';
import FullCalendar from '@fullcalendar/vue3';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import type { CalendarOptions, EventClickArg, DatesSetArg } from '@fullcalendar/core';
import { AlertTriangle, Loader2, Users } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AppointmentDetailsSheet } from '@/components/calendars/settings';
import {
  useCalendarAppointments,
  APPOINTMENT_STATUS_COLORS,
  getAttendeeDisplayName,
  isAllDayAppointment,
} from '@/composables/useCalendarAppointments';
import { AppointmentStatus, type AppointmentResponseDto } from '@/types';

const { t, locale } = useI18n();

const {
  filteredAppointments,
  selectedAppointment,
  isLoading,
  isConfirming,
  isCancelling,
  hasError,
  error,
  statusFilter,
  fetchAppointments,
  confirmAppointment,
  cancelAppointment,
  setDateRange,
  selectAppointment,
  clearSelection,
} = useCalendarAppointments();

onMounted(() => {
  void fetchAppointments();
});

const calendarRef = ref<InstanceType<typeof FullCalendar> | null>(null);
const isSheetOpen = ref(false);
const isMobile = useMediaQuery('(max-width: 768px)');

const statusOptions = [
  { value: 'all', labelKey: 'calendars.settings.appointments.status.all' },
  { value: AppointmentStatus.PENDING, labelKey: 'calendars.settings.appointments.status.pending' },
  {
    value: AppointmentStatus.CONFIRMED,
    labelKey: 'calendars.settings.appointments.status.confirmed',
  },
  {
    value: AppointmentStatus.CANCELLED,
    labelKey: 'calendars.settings.appointments.status.cancelled',
  },
];

const calendarEvents = computed(() =>
  filteredAppointments.value.map((apt) => ({
    id: apt.id,
    title: getAttendeeDisplayName(
      apt.attendeeInfo,
      t('calendars.settings.appointments.details.noAttendee'),
    ),
    allDay: isAllDayAppointment(apt),
    start: apt.startDate ?? apt.start,
    end: apt.endDate ?? apt.end,
    backgroundColor: APPOINTMENT_STATUS_COLORS[apt.status] || '#6b7280',
    borderColor: APPOINTMENT_STATUS_COLORS[apt.status] || '#6b7280',
    textColor: '#ffffff',
    extendedProps: { appointment: apt },
  })),
);

const calendarOptions = computed<CalendarOptions>(() => ({
  plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin],
  initialView: isMobile.value ? 'timeGridDay' : 'timeGridWeek',
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
  },
  height: 'auto',
  nowIndicator: true,
  slotMinTime: '06:00:00',
  slotMaxTime: '22:00:00',
  allDaySlot: true,
  weekends: true,
  editable: false,
  selectable: false,
  eventDisplay: 'block',
  dayMaxEvents: true,
  navLinks: true,
  locale: locale.value,
  buttonText: {
    today: t('calendars.settings.appointments.today'),
    month: t('calendars.settings.appointments.views.month'),
    week: t('calendars.settings.appointments.views.week'),
    day: t('calendars.settings.appointments.views.day'),
    list: t('calendars.settings.appointments.views.list'),
  },
  events: calendarEvents.value,
  eventClick: handleEventClick,
  datesSet: handleDatesSet,
}));

function handleEventClick(info: EventClickArg) {
  info.jsEvent.preventDefault();
  selectAppointment(info.event.extendedProps.appointment as AppointmentResponseDto);
  isSheetOpen.value = true;
}

function handleDatesSet(info: DatesSetArg) {
  setDateRange(info.start, info.end);
  void fetchAppointments();
}

function handleSheetOpenChange(open: boolean) {
  isSheetOpen.value = open;
  if (!open) {
    clearSelection();
  }
}

async function handleConfirm() {
  if (!selectedAppointment.value) return;
  await confirmAppointment(selectedAppointment.value.id);
}

async function handleCancel(reason?: string) {
  if (!selectedAppointment.value) return;
  const success = await cancelAppointment(selectedAppointment.value.id, reason);
  if (success) {
    isSheetOpen.value = false;
  }
}

function handleRetry() {
  void fetchAppointments();
}

watch(isMobile, (mobile) => {
  calendarRef.value?.getApi()?.changeView(mobile ? 'timeGridDay' : 'timeGridWeek');
});

watch(statusFilter, () => {
  void fetchAppointments();
});

watch(locale, (newLocale) => {
  const api = calendarRef.value?.getApi();
  if (!api) return;
  api.setOption('locale', newLocale);
  api.setOption('buttonText', {
    today: t('calendars.settings.appointments.today'),
    month: t('calendars.settings.appointments.views.month'),
    week: t('calendars.settings.appointments.views.week'),
    day: t('calendars.settings.appointments.views.day'),
    list: t('calendars.settings.appointments.views.list'),
  });
});

watch(
  calendarEvents,
  (newEvents) => {
    const api = calendarRef.value?.getApi();
    if (!api) return;
    api.removeAllEvents();
    api.addEventSource(newEvents);
  },
  { deep: true },
);
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <Select v-model="statusFilter">
        <SelectTrigger class="w-45">
          <SelectValue :placeholder="t('calendars.settings.appointments.status.all')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="option in statusOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ t(option.labelKey) }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <!-- Error State -->
    <div
      v-if="hasError"
      class="flex flex-col items-center justify-center py-12 text-center"
    >
      <AlertTriangle class="text-destructive mb-4 h-12 w-12" />
      <h3 class="text-lg font-semibold">
        {{ t('calendars.settings.appointments.error.title') }}
      </h3>
      <p class="text-muted-foreground mt-1 max-w-sm">
        {{ error }}
      </p>
      <Button
        variant="outline"
        class="mt-4"
        @click="handleRetry"
      >
        {{ t('common.actions.retry') }}
      </Button>
    </div>

    <!-- Calendar -->
    <div
      v-else
      class="appointments-calendar relative"
    >
      <div
        v-if="isLoading"
        class="bg-background/50 absolute inset-0 z-10 flex items-center justify-center"
      >
        <Loader2 class="text-muted-foreground h-8 w-8 animate-spin" />
      </div>
      <FullCalendar
        ref="calendarRef"
        :options="calendarOptions"
      >
        <template #eventContent="arg">
          <span
            v-if="arg.view.type.startsWith('list')"
            class="inline-flex items-center gap-1"
          >
            <Users
              v-if="arg.event.extendedProps.appointment?.group"
              class="h-3.5 w-3.5 shrink-0"
              :aria-label="t('calendars.settings.appointments.group.badge')"
            />
            {{ arg.event.title }}
          </span>
          <div
            v-else
            class="fc-event-main-frame"
          >
            <div
              v-if="arg.timeText"
              class="fc-event-time"
            >
              {{ arg.timeText }}
            </div>
            <div class="fc-event-title-container">
              <div class="fc-event-title fc-sticky flex items-center gap-1">
                <Users
                  v-if="arg.event.extendedProps.appointment?.group"
                  class="h-3 w-3 shrink-0"
                  :aria-label="t('calendars.settings.appointments.group.badge')"
                />
                <span class="truncate">{{ arg.event.title }}</span>
              </div>
            </div>
          </div>
        </template>
      </FullCalendar>
    </div>

    <AppointmentDetailsSheet
      :open="isSheetOpen"
      :appointment="selectedAppointment"
      :is-confirming="isConfirming"
      :is-cancelling="isCancelling"
      @update:open="handleSheetOpenChange"
      @confirm="handleConfirm"
      @cancel="handleCancel"
    />
  </div>
</template>

<style>
.appointments-calendar {
  --fc-border-color: var(--border);
  --fc-page-bg-color: transparent;
  --fc-neutral-bg-color: var(--muted);
  --fc-button-bg-color: var(--secondary);
  --fc-button-border-color: var(--border);
  --fc-button-text-color: var(--secondary-foreground);
  --fc-button-hover-bg-color: var(--accent);
  --fc-button-hover-border-color: var(--border);
  --fc-button-active-bg-color: color-mix(in oklch, var(--foreground) 12%, var(--secondary));
  --fc-button-active-border-color: var(--border);
  --fc-button-active-text-color: var(--foreground);
  --fc-today-bg-color: color-mix(in oklch, var(--accent) 30%, transparent);
  --fc-now-indicator-color: var(--primary);
  --fc-event-border-color: transparent;
  --fc-list-event-hover-bg-color: var(--accent);
  --fc-highlight-color: color-mix(in oklch, var(--accent) 20%, transparent);
}

.appointments-calendar .fc {
  font-family: inherit;
}

.appointments-calendar .fc-event {
  cursor: pointer;
  border-radius: calc(var(--radius) - 2px);
}

.appointments-calendar .fc-button {
  border-radius: var(--radius);
}

.appointments-calendar .fc-button:focus {
  box-shadow:
    0 0 0 2px var(--background),
    0 0 0 4px var(--ring);
  outline: none;
}

.appointments-calendar .fc-scrollgrid {
  overflow: hidden;
}

.appointments-calendar .fc-col-header-cell-cushion,
.appointments-calendar .fc-daygrid-day-number {
  color: var(--foreground);
  text-decoration: none;
}

.appointments-calendar .fc-timegrid-slot-label {
  color: var(--muted-foreground);
}

.appointments-calendar .fc-list-day-cushion {
  background-color: var(--muted);
}

@media (max-width: 768px) {
  .appointments-calendar .fc-toolbar {
    flex-direction: column;
    gap: 0.75rem;
  }

  .appointments-calendar .fc-toolbar-chunk {
    display: flex;
    justify-content: center;
  }
}
</style>
