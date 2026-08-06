import { readonly, ref, watch, type DeepReadonly, type Ref } from 'vue';
import {
  useI18n,
  useBookingApi,
  formatCalendarDate,
  type AvailabilitySlotDto,
  type UserFacingError,
} from '#imports';
import { getLocalTimeZone, today } from '@internationalized/date';

const DEFAULT_PREVIEW_HOURS_START = 9;
const DEFAULT_PREVIEW_HOURS_END = 17;
const DEFAULT_LOOKAHEAD_DAYS = 30;
const MAX_REQUEST_WINDOW_DAYS = 31;
const MAX_LOOKAHEAD_DAYS = 731;

export interface AvailabilityOptions {
  calendarFormId: Ref<string | undefined>;
  previewMode: Ref<boolean>;
  selectedDuration: Ref<number | null>;
  selectedCalendarDate: Ref<string>;
  lookaheadDays?: Ref<number>;
  previewHoursStart?: Ref<number>;
  previewHoursEnd?: Ref<number>;
}

export interface AvailabilityState {
  isLoadingSlots: Readonly<Ref<boolean>>;
  fetchError: Readonly<Ref<UserFacingError | null>>;
  externalDataDegraded: Readonly<Ref<boolean>>;
  availableSlots: DeepReadonly<Ref<AvailabilitySlotDto[]>>;
  fetchAvailability: () => Promise<void>;
  generatePreviewSlots: (dateStr: string, duration: number) => AvailabilitySlotDto[];
  clearSlots: () => void;
  setPreviewSlots: (dateStr: string, duration: number) => void;
}

export function useAvailability(options: AvailabilityOptions): AvailabilityState {
  const { t } = useI18n();
  const { getAvailability } = useBookingApi();

  const isLoadingSlots = ref(false);
  const fetchError = ref<UserFacingError | null>(null);
  const availableSlots = ref<AvailabilitySlotDto[]>([]);
  const externalDataDegraded = ref(false);
  let latestFetchId = 0;

  function generatePreviewSlots(dateStr: string, duration: number): AvailabilitySlotDto[] {
    const slots: AvailabilitySlotDto[] = [];
    const baseDate = new Date(dateStr);
    const hoursStart = options.previewHoursStart?.value ?? DEFAULT_PREVIEW_HOURS_START;
    const hoursEnd = options.previewHoursEnd?.value ?? DEFAULT_PREVIEW_HOURS_END;

    for (let hour = hoursStart; hour < hoursEnd; hour++) {
      const start = new Date(baseDate);
      start.setHours(hour, 0, 0, 0);

      const end = new Date(start);
      end.setMinutes(start.getMinutes() + duration);

      if (end.getHours() <= hoursEnd) {
        slots.push({
          date: dateStr,
          start: start.toISOString(),
          end: end.toISOString(),
        });
      }
    }
    return slots;
  }

  function resolvedLookahead(): number {
    const configured = options.lookaheadDays?.value ?? DEFAULT_LOOKAHEAD_DAYS;
    if (!Number.isFinite(configured)) return DEFAULT_LOOKAHEAD_DAYS;
    return Math.min(Math.max(Math.trunc(configured), 0), MAX_LOOKAHEAD_DAYS);
  }

  function clearSlots() {
    availableSlots.value = [];
    externalDataDegraded.value = false;
  }

  function setPreviewSlots(dateStr: string, duration: number) {
    availableSlots.value = generatePreviewSlots(dateStr, duration);
  }

  async function fetchAvailability(): Promise<void> {
    if (!options.calendarFormId.value || options.previewMode.value) return;

    const fetchId = ++latestFetchId;

    isLoadingSlots.value = true;
    fetchError.value = null;

    try {
      const todayDate = today(getLocalTimeZone());
      const lookahead = resolvedLookahead();
      const slots: AvailabilitySlotDto[] = [];
      let degraded = false;

      for (let offset = 0; offset <= lookahead; offset += MAX_REQUEST_WINDOW_DAYS) {
        const windowEnd = Math.min(offset + MAX_REQUEST_WINDOW_DAYS - 1, lookahead);

        const response = await getAvailability(options.calendarFormId.value, {
          startDate: formatCalendarDate(todayDate.add({ days: offset })),
          endDate: formatCalendarDate(todayDate.add({ days: windowEnd })),
          slotDuration: options.selectedDuration.value ?? undefined,
        });

        if (fetchId !== latestFetchId) return;

        slots.push(...response.availableSlots);
        degraded = degraded || response.externalDataDegraded === true;
      }

      availableSlots.value = slots;
      externalDataDegraded.value = degraded;
    } catch {
      if (fetchId !== latestFetchId) return;

      externalDataDegraded.value = false;
      fetchError.value = {
        message: t('forms.render.templates.dateTimeSelect.fetchError'),
        retryable: true,
      };
    } finally {
      if (fetchId === latestFetchId) {
        isLoadingSlots.value = false;
      }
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
    externalDataDegraded: readonly(externalDataDegraded),
    availableSlots: readonly(availableSlots),
    fetchAvailability,
    generatePreviewSlots,
    clearSlots,
    setPreviewSlots,
  };
}
