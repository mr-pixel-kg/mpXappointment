import { readonly, ref, watch, type DeepReadonly, type Ref } from 'vue';
import { useI18n } from '#imports';
import { getLocalTimeZone, today } from '@internationalized/date';
import type { AvailabilitySlotDto, UserFacingError } from '../types';
import { useBookingApi } from './useBookingApi';
import { formatCalendarDate } from '../utils/helpers';

const PREVIEW_WORKING_HOURS_START = 9;
const PREVIEW_WORKING_HOURS_END = 17;
const LOOKAHEAD_DAYS = 30;

export interface AvailabilityState {
  isLoadingSlots: Readonly<Ref<boolean>>;
  fetchError: Readonly<Ref<UserFacingError | null>>;
  availableSlots: DeepReadonly<Ref<AvailabilitySlotDto[]>>;
  fetchAvailability: () => Promise<void>;
  generatePreviewSlots: (dateStr: string, duration: number) => AvailabilitySlotDto[];
  clearSlots: () => void;
  setPreviewSlots: (dateStr: string, duration: number) => void;
}

export function useAvailability(options: {
  calendarFormId: Ref<string | undefined>;
  previewMode: Ref<boolean>;
  selectedDuration: Ref<number | null>;
  selectedCalendarDate: Ref<string>;
}): AvailabilityState {
  const { t } = useI18n();
  const { getAvailability } = useBookingApi();

  const isLoadingSlots = ref(false);
  const fetchError = ref<UserFacingError | null>(null);
  const availableSlots = ref<AvailabilitySlotDto[]>([]);

  function generatePreviewSlots(dateStr: string, duration: number): AvailabilitySlotDto[] {
    const slots: AvailabilitySlotDto[] = [];
    const baseDate = new Date(dateStr);

    for (let hour = PREVIEW_WORKING_HOURS_START; hour < PREVIEW_WORKING_HOURS_END; hour++) {
      const start = new Date(baseDate);
      start.setHours(hour, 0, 0, 0);

      const end = new Date(start);
      end.setMinutes(start.getMinutes() + duration);

      if (end.getHours() <= PREVIEW_WORKING_HOURS_END) {
        slots.push({
          date: dateStr,
          start: start.toISOString(),
          end: end.toISOString(),
        });
      }
    }
    return slots;
  }

  function clearSlots() {
    availableSlots.value = [];
  }

  function setPreviewSlots(dateStr: string, duration: number) {
    availableSlots.value = generatePreviewSlots(dateStr, duration);
  }

  async function fetchAvailability(): Promise<void> {
    if (!options.calendarFormId.value || options.previewMode.value) return;

    isLoadingSlots.value = true;
    fetchError.value = null;

    try {
      const todayDate = today(getLocalTimeZone());
      const startDate = formatCalendarDate(todayDate);
      const endDateObj = todayDate.add({ days: LOOKAHEAD_DAYS });
      const endDate = formatCalendarDate(endDateObj);

      const response = await getAvailability(options.calendarFormId.value, {
        startDate,
        endDate,
        slotDuration: options.selectedDuration.value ?? undefined,
      });

      availableSlots.value = response.availableSlots;
    } catch {
      fetchError.value = {
        message: t('forms.render.templates.dateTimeSelect.fetchError'),
        retryable: true,
      };
    } finally {
      isLoadingSlots.value = false;
    }
  }

  watch(
    () => options.selectedDuration.value,
    () => {
      if (options.previewMode.value) {
        if (options.selectedCalendarDate.value && options.selectedDuration.value) {
          setPreviewSlots(options.selectedCalendarDate.value, options.selectedDuration.value);
        }
      } else {
        clearSlots();
        fetchAvailability();
      }
    },
  );

  return {
    isLoadingSlots: readonly(isLoadingSlots),
    fetchError: readonly(fetchError),
    availableSlots: readonly(availableSlots),
    fetchAvailability,
    generatePreviewSlots,
    clearSlots,
    setPreviewSlots,
  };
}
