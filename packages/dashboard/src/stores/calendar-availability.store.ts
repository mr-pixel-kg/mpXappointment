import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { calendarAvailabilityApi } from '@/api/calendar-availability.api';
import { useOrganizationStore } from './organization.store';
import { useCalendarStore } from './calendar.store';
import { getApiErrorMessage } from '@/utils/error';
import {
  createEmptySchedule,
  scheduleToDtos,
  type DayKey,
  type DaySchedule,
} from '@/lib/availability/slots';
import type {
  AvailabilitySchedule,
  AvailabilityOverride,
  CreateOverrideDto,
  UpdateOverrideDto,
  GetOverridesQueryDto,
} from '@/types';

export const useCalendarAvailabilityStore = defineStore('calendarAvailability', () => {
  const { t } = useI18n();
  const organizationStore = useOrganizationStore();
  const calendarStore = useCalendarStore();

  const schedules = ref<AvailabilitySchedule[]>([]);
  const overrides = ref<AvailabilityOverride[]>([]);
  const isLoading = ref(false);
  const isLoadingOverrides = ref(false);
  const isSaving = ref(false);
  const originalScheduleJson = ref<string>('');

  const weeklySchedule = computed<Record<DayKey, DaySchedule>>(() => {
    const result = createEmptySchedule();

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

  function resetState(): void {
    schedules.value = [];
    overrides.value = [];
    originalScheduleJson.value = '';
  }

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

    isSaving.value = true;
    try {
      schedules.value = await calendarAvailabilityApi.bulkSetSchedules(organizationId, calendarId, {
        schedules: scheduleToDtos(schedule),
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

  function hasScheduleChanges(currentSchedule: Record<DayKey, DaySchedule>): boolean {
    return JSON.stringify(currentSchedule) !== originalScheduleJson.value;
  }

  async function fetchOverrides(query?: GetOverridesQueryDto): Promise<void> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return;

    isLoadingOverrides.value = true;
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
      isLoadingOverrides.value = false;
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

  async function createOverridesBulk(
    items: CreateOverrideDto[],
  ): Promise<{ created: number; failed: number }> {
    const organizationId = organizationStore.currentOrganizationId;
    const calendarId = calendarStore.currentCalendarId;

    if (!organizationId || !calendarId) return { created: 0, failed: items.length };

    const results = await Promise.allSettled(
      items.map((data) => calendarAvailabilityApi.createOverride(organizationId, calendarId, data)),
    );

    let created = 0;
    let failed = 0;
    for (const result of results) {
      if (result.status === 'fulfilled') {
        overrides.value.push(result.value);
        created++;
      } else {
        failed++;
      }
    }

    if (created > 0 && failed === 0) {
      toast.success(t('calendars.settings.availability.overrides.createdMany', { count: created }));
    } else if (created > 0 && failed > 0) {
      toast.warning(
        t('calendars.settings.availability.messages.overridesBulkPartial', { created, failed }),
      );
    } else {
      toast.error(t('calendars.settings.availability.messages.overridesBulkCreateError'));
    }

    return { created, failed };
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

  watch(
    () => calendarStore.currentCalendarId,
    (newId, oldId) => {
      if (newId !== oldId) {
        resetState();
      }
    },
  );

  return {
    overrides,
    isLoading,
    isLoadingOverrides,
    isSaving,

    weeklySchedule,

    fetchSchedules,
    saveSchedules,
    hasScheduleChanges,

    fetchOverrides,
    createOverride,
    createOverridesBulk,
    updateOverride,
    deleteOverride,
  };
});
