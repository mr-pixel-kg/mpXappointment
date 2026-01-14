import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { calendarAvailabilityApi } from '@/api/calendar-availability.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { useCalendarStore } from '@/stores/calendar.store';
import { getApiErrorMessage } from '@/utils/error';
import type { DayOfWeek, AvailabilitySchedule, CreateAvailabilitySchedule } from '@/types';

export type DayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface TimeSlot {
  id: string;
  start: string;
  end: string;
}

export interface DaySchedule {
  enabled: boolean;
  slots: TimeSlot[];
}

function createEmptyWeeklySchedule(): Record<DayKey, DaySchedule> {
  return {
    monday: { enabled: false, slots: [] },
    tuesday: { enabled: false, slots: [] },
    wednesday: { enabled: false, slots: [] },
    thursday: { enabled: false, slots: [] },
    friday: { enabled: false, slots: [] },
    saturday: { enabled: false, slots: [] },
    sunday: { enabled: false, slots: [] },
  };
}

export function useCalendarAvailability() {
  const { t } = useI18n();
  const organizationStore = useOrganizationStore();
  const calendarStore = useCalendarStore();

  const schedules = ref<AvailabilitySchedule[]>([]);
  const isLoading = ref(false);
  const isSaving = ref(false);
  const originalScheduleJson = ref<string>('');

  const weeklySchedule = computed<Record<DayKey, DaySchedule>>(() => {
    const result = createEmptyWeeklySchedule();

    for (const schedule of schedules.value) {
      const dayKey = schedule.dayOfWeek as DayKey;
      if (dayKey && result[dayKey]) {
        if (schedule.isActive) {
          result[dayKey].enabled = true;
        }
        result[dayKey].slots.push({
          id: schedule.id,
          start: schedule.startTime,
          end: schedule.endTime,
        });
      }
    }

    for (const day of Object.keys(result) as DayKey[]) {
      result[day].slots.sort((a, b) => a.start.localeCompare(b.start));
    }

    return result;
  });

  async function fetchSchedules(): Promise<void> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return;

    isLoading.value = true;
    try {
      schedules.value = await calendarAvailabilityApi.getSchedules(organizationId, calendarId);
      originalScheduleJson.value = JSON.stringify(weeklySchedule.value);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('calendars.settings.availability.messages.loadError')),
      );
    } finally {
      isLoading.value = false;
    }
  }

  async function saveSchedules(schedule: Record<DayKey, DaySchedule>): Promise<boolean> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return false;

    const apiSchedules: CreateAvailabilitySchedule[] = [];

    for (const [day, daySchedule] of Object.entries(schedule) as [DayKey, DaySchedule][]) {
      for (const slot of daySchedule.slots) {
        apiSchedules.push({
          dayOfWeek: day as DayOfWeek,
          startTime: slot.start,
          endTime: slot.end,
          isActive: daySchedule.enabled,
        });
      }
    }

    isSaving.value = true;
    try {
      schedules.value = await calendarAvailabilityApi.bulkSetSchedules(organizationId, calendarId, {
        schedules: apiSchedules,
      });
      originalScheduleJson.value = JSON.stringify(weeklySchedule.value);
      toast.success(t('calendars.settings.availability.messages.schedulesSaved'));
      return true;
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('calendars.settings.availability.messages.schedulesSaveError')),
      );
      return false;
    } finally {
      isSaving.value = false;
    }
  }

  function hasChanges(currentSchedule: Record<DayKey, DaySchedule>): boolean {
    return JSON.stringify(currentSchedule) !== originalScheduleJson.value;
  }

  return {
    schedules,
    weeklySchedule,
    isLoading,
    isSaving,
    fetchSchedules,
    saveSchedules,
    hasChanges,
  };
}
