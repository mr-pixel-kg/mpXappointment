import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { calendarAvailabilityApi } from '@/api/calendar-availability.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { useCalendarStore } from '@/stores/calendar.store';
import { getApiErrorMessage } from '@/utils/error';
import type {
  DayOfWeek,
  AvailabilitySchedule,
  AvailabilityOverride,
  CreateScheduleDto,
  CreateOverrideDto,
  UpdateOverrideDto,
  GetOverridesQueryDto,
} from '@/types';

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
  const overrides = ref<AvailabilityOverride[]>([]);
  const isLoading = ref(false);
  const isSaving = ref(false);
  const originalScheduleJson = ref<string>('');

  const weeklySchedule = computed<Record<DayKey, DaySchedule>>(() => {
    const result = createEmptyWeeklySchedule();

    for (const schedule of schedules.value) {
      const dayKey = schedule.dayOfWeek as DayKey;
      if (dayKey && result[dayKey]) {
        result[dayKey].enabled = true;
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

  const schedulesByDay = computed(() => {
    const grouped = new Map<DayKey, AvailabilitySchedule[]>();
    for (const s of schedules.value) {
      const existing = grouped.get(s.dayOfWeek as DayKey) ?? [];
      existing.push(s);
      grouped.set(s.dayOfWeek as DayKey, existing);
    }
    return grouped;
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

  async function createSchedule(data: CreateScheduleDto): Promise<AvailabilitySchedule | null> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return null;

    try {
      const schedule = await calendarAvailabilityApi.createSchedule(
        organizationId,
        calendarId,
        data,
      );
      schedules.value.push(schedule);
      return schedule;
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          t('calendars.settings.availability.messages.scheduleCreateError'),
        ),
      );
      return null;
    }
  }

  async function deleteSchedule(scheduleId: string): Promise<boolean> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return false;

    try {
      await calendarAvailabilityApi.deleteSchedule(organizationId, calendarId, scheduleId);
      schedules.value = schedules.value.filter((s) => s.id !== scheduleId);
      return true;
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          t('calendars.settings.availability.messages.scheduleDeleteError'),
        ),
      );
      return false;
    }
  }

  async function saveSchedules(schedule: Record<DayKey, DaySchedule>): Promise<boolean> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return false;

    const apiSchedules: CreateScheduleDto[] = [];

    for (const [day, daySchedule] of Object.entries(schedule) as [DayKey, DaySchedule][]) {
      if (daySchedule.enabled) {
        for (const slot of daySchedule.slots) {
          apiSchedules.push({
            dayOfWeek: day as DayOfWeek,
            startTime: slot.start,
            endTime: slot.end,
          });
        }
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

  async function fetchOverrides(query?: GetOverridesQueryDto): Promise<void> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return;

    isLoading.value = true;
    try {
      overrides.value = await calendarAvailabilityApi.getOverrides(
        organizationId,
        calendarId,
        query,
      );
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('calendars.settings.availability.messages.loadOverridesError')),
      );
    } finally {
      isLoading.value = false;
    }
  }

  async function createOverride(data: CreateOverrideDto): Promise<AvailabilityOverride | null> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return null;

    try {
      const override = await calendarAvailabilityApi.createOverride(
        organizationId,
        calendarId,
        data,
      );
      overrides.value.push(override);
      toast.success(t('calendars.settings.availability.messages.overrideCreated'));
      return override;
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          t('calendars.settings.availability.messages.overrideCreateError'),
        ),
      );
      return null;
    }
  }

  async function updateOverride(
    overrideId: string,
    data: UpdateOverrideDto,
  ): Promise<AvailabilityOverride | null> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return null;

    try {
      const updated = await calendarAvailabilityApi.updateOverride(
        organizationId,
        calendarId,
        overrideId,
        data,
      );
      const index = overrides.value.findIndex((o) => o.id === overrideId);
      if (index !== -1) {
        overrides.value[index] = updated;
      }
      toast.success(t('calendars.settings.availability.messages.overrideUpdated'));
      return updated;
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          t('calendars.settings.availability.messages.overrideUpdateError'),
        ),
      );
      return null;
    }
  }

  async function deleteOverride(overrideId: string): Promise<boolean> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return false;

    try {
      await calendarAvailabilityApi.deleteOverride(organizationId, calendarId, overrideId);
      overrides.value = overrides.value.filter((o) => o.id !== overrideId);
      toast.success(t('calendars.settings.availability.messages.overrideDeleted'));
      return true;
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          t('calendars.settings.availability.messages.overrideDeleteError'),
        ),
      );
      return false;
    }
  }

  async function blockDateRange(
    start: Date,
    end: Date,
    title?: string,
  ): Promise<AvailabilityOverride | null> {
    return createOverride({
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      isAvailable: false,
      title,
    });
  }

  async function addExtraAvailability(
    start: Date,
    end: Date,
    title?: string,
  ): Promise<AvailabilityOverride | null> {
    return createOverride({
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      isAvailable: true,
      title,
    });
  }

  function hasScheduleChanges(currentSchedule: Record<DayKey, DaySchedule>): boolean {
    return JSON.stringify(currentSchedule) !== originalScheduleJson.value;
  }

  return {
    schedules,
    overrides,
    isLoading,
    isSaving,

    weeklySchedule,
    schedulesByDay,

    fetchSchedules,
    createSchedule,
    deleteSchedule,
    saveSchedules,

    fetchOverrides,
    createOverride,
    updateOverride,
    deleteOverride,

    blockDateRange,
    addExtraAvailability,
    hasScheduleChanges,
  };
}
