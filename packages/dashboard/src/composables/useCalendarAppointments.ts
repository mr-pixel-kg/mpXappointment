import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { appointmentsApi } from '@/api/appointments.api';
import { useCalendarStore } from '@/stores/calendar.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { getApiErrorMessage } from '@/utils/error';
import { toInclusiveLastDate } from '@/lib/availability/overrides';
import {
  AppointmentStatus,
  AppointmentTimeKind,
  type AppointmentResponseDto,
  type AttendeeInfo,
} from '@/types';

export const APPOINTMENT_STATUS_COLORS: Record<AppointmentStatus, string> = {
  [AppointmentStatus.PENDING]: '#eab308',
  [AppointmentStatus.CONFIRMED]: '#22c55e',
  [AppointmentStatus.CANCELLED]: '#ef4444',
};

export function getAttendeeDisplayName(
  attendeeInfo: AttendeeInfo | null,
  fallback: string,
): string {
  if (!attendeeInfo) return fallback;
  const { firstName, lastName, email } = attendeeInfo;
  if (firstName || lastName) {
    return [firstName, lastName].filter(Boolean).join(' ');
  }
  return email || fallback;
}

export function isAllDayAppointment(appointment: {
  timeKind?: AppointmentTimeKind;
  startDate?: string | null;
  endDate?: string | null;
}): boolean {
  return (
    appointment.timeKind === AppointmentTimeKind.ALL_DAY &&
    Boolean(appointment.startDate) &&
    Boolean(appointment.endDate)
  );
}

export function allDayAppointmentDayCount(startDate: string, endDate: string): number {
  const first = new Date(`${startDate}T00:00:00Z`).getTime();
  const last = new Date(`${endDate}T00:00:00Z`).getTime();
  return Math.round((last - first) / 86_400_000);
}

export function formatAllDayAppointmentRange(startDate: string, endDate: string): string {
  const lastDate = toInclusiveLastDate(endDate);
  const options: Intl.DateTimeFormatOptions = { dateStyle: 'full', timeZone: 'UTC' };
  const first = new Date(`${startDate}T00:00:00Z`);

  if (startDate === lastDate) {
    return first.toLocaleDateString(undefined, options);
  }

  const last = new Date(`${lastDate}T00:00:00Z`);
  return `${first.toLocaleDateString(undefined, options)} - ${last.toLocaleDateString(undefined, options)}`;
}

export function useCalendarAppointments() {
  const { t } = useI18n();

  const { currentCalendarId } = storeToRefs(useCalendarStore());
  const { currentOrganizationId } = storeToRefs(useOrganizationStore());

  const appointments = ref<AppointmentResponseDto[]>([]);
  const selectedAppointment = ref<AppointmentResponseDto | null>(null);
  const isLoading = ref(false);
  const isConfirming = ref(false);
  const isCancelling = ref(false);
  const error = ref<string | null>(null);

  const dateRange = ref<{ start: Date; end: Date } | null>(null);
  const statusFilter = ref<AppointmentStatus | 'all'>('all');

  const filteredAppointments = computed(() => {
    if (statusFilter.value === 'all') {
      return appointments.value;
    }
    return appointments.value.filter((apt) => apt.status === statusFilter.value);
  });

  const isEmpty = computed(
    () => !isLoading.value && !error.value && appointments.value.length === 0,
  );
  const hasError = computed(() => error.value !== null);

  function updateAppointmentInList(updated: AppointmentResponseDto): void {
    const index = appointments.value.findIndex((apt) => apt.id === updated.id);
    if (index !== -1) {
      appointments.value[index] = updated;
    }
    if (selectedAppointment.value?.id === updated.id) {
      selectedAppointment.value = updated;
    }
  }

  async function fetchAppointments(): Promise<void> {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    error.value = null;
    isLoading.value = true;

    try {
      const query: {
        limit: number;
        startDate?: string;
        endDate?: string;
        status?: AppointmentStatus;
      } = {
        limit: 250,
      };

      if (dateRange.value) {
        query.startDate = dateRange.value.start.toISOString();
        query.endDate = dateRange.value.end.toISOString();
      }

      if (statusFilter.value && statusFilter.value !== 'all') {
        query.status = statusFilter.value;
      }

      const response = await appointmentsApi.findAll(
        currentOrganizationId.value,
        currentCalendarId.value,
        query,
      );
      appointments.value = response.items;
    } catch (err) {
      error.value = getApiErrorMessage(
        err,
        t('calendars.settings.appointments.messages.loadError'),
      );
      toast.error(error.value);
    } finally {
      isLoading.value = false;
    }
  }

  async function confirmAppointment(appointmentId: string): Promise<boolean> {
    if (!currentOrganizationId.value || !currentCalendarId.value) return false;

    isConfirming.value = true;
    try {
      const updated = await appointmentsApi.confirm(
        currentOrganizationId.value,
        currentCalendarId.value,
        appointmentId,
      );
      updateAppointmentInList(updated);
      toast.success(t('calendars.settings.appointments.messages.confirmed'));
      return true;
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, t('calendars.settings.appointments.messages.confirmError')),
      );
      return false;
    } finally {
      isConfirming.value = false;
    }
  }

  async function cancelAppointment(appointmentId: string, reason?: string): Promise<boolean> {
    if (!currentOrganizationId.value || !currentCalendarId.value) return false;

    isCancelling.value = true;
    try {
      const updated = await appointmentsApi.cancel(
        currentOrganizationId.value,
        currentCalendarId.value,
        appointmentId,
        reason ? { reason } : undefined,
      );
      updateAppointmentInList(updated);
      toast.success(t('calendars.settings.appointments.messages.cancelled'));
      return true;
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, t('calendars.settings.appointments.messages.cancelError')),
      );
      return false;
    } finally {
      isCancelling.value = false;
    }
  }

  function setDateRange(start: Date, end: Date): void {
    dateRange.value = { start, end };
  }

  function selectAppointment(appointment: AppointmentResponseDto | null): void {
    selectedAppointment.value = appointment;
  }

  function clearSelection(): void {
    selectedAppointment.value = null;
  }

  function reset(): void {
    appointments.value = [];
    selectedAppointment.value = null;
    error.value = null;
    dateRange.value = null;
    statusFilter.value = 'all';
  }

  return {
    appointments: computed(() => appointments.value),
    filteredAppointments,
    selectedAppointment: computed(() => selectedAppointment.value),
    isLoading: computed(() => isLoading.value),
    isConfirming: computed(() => isConfirming.value),
    isCancelling: computed(() => isCancelling.value),
    isEmpty,
    hasError,
    error: computed(() => error.value),
    statusFilter,
    dateRange: computed(() => dateRange.value),

    fetchAppointments,
    confirmAppointment,
    cancelAppointment,
    setDateRange,
    selectAppointment,
    clearSelection,
    reset,
  };
}
