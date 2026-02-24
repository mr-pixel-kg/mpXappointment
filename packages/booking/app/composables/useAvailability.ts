import { ref, watch, type Ref } from 'vue';
import { getLocalTimeZone, today } from '@internationalized/date';
import type { AvailabilitySlotDto } from '~/types';

const PREVIEW_WORKING_HOURS_START = 9;
const PREVIEW_WORKING_HOURS_END = 17;
const LOOKAHEAD_DAYS = 30;

export interface AvailabilityState {
  isLoadingSlots: Readonly<Ref<boolean>>;
  fetchError: Readonly<Ref<string | null>>;
  availableSlots: Ref<AvailabilitySlotDto[]>;
  fetchAvailability: () => Promise<void>;
  generatePreviewSlots: (dateStr: string, duration: number) => AvailabilitySlotDto[];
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
  const fetchError = ref<string | null>(null);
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

  async function fetchAvailability(): Promise<void> {
    if (!options.calendarFormId.value || options.previewMode.value) return;

    isLoadingSlots.value = true;
    fetchError.value = null;

    try {
      const todayDate = today(getLocalTimeZone());
      const startDate = `${todayDate.year}-${String(todayDate.month).padStart(2, '0')}-${String(todayDate.day).padStart(2, '0')}`;
      const endDateObj = todayDate.add({ days: LOOKAHEAD_DAYS });
      const endDate = `${endDateObj.year}-${String(endDateObj.month).padStart(2, '0')}-${String(endDateObj.day).padStart(2, '0')}`;

      const response = await getAvailability(options.calendarFormId.value, {
        startDate,
        endDate,
        slotDuration: options.selectedDuration.value ?? undefined,
      });

      availableSlots.value = response.availableSlots;
    } catch (e) {
      fetchError.value = t('forms.render.templates.dateTimeSelect.fetchError');
      console.error('Failed to fetch availability:', e);
    } finally {
      isLoadingSlots.value = false;
    }
  }

  watch(
    () => options.selectedDuration.value,
    () => {
      if (options.previewMode.value) {
        if (options.selectedCalendarDate.value && options.selectedDuration.value) {
          availableSlots.value = generatePreviewSlots(
            options.selectedCalendarDate.value,
            options.selectedDuration.value,
          );
        }
      } else {
        availableSlots.value = [];
        fetchAvailability();
      }
    },
  );

  return {
    isLoadingSlots: readonly(isLoadingSlots),
    fetchError: readonly(fetchError),
    availableSlots,
    fetchAvailability,
    generatePreviewSlots,
  };
}
