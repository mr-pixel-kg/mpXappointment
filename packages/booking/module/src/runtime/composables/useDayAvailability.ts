import { readonly, ref, shallowRef, type Ref } from 'vue';
import {
  useI18n,
  useBookingApi,
  formatCalendarDate,
  DateRangeSpanMode,
  DateRangeUnit,
  type AvailabilityDayDto,
  type DateRangeSelectConfig,
  type UserFacingError,
} from '#imports';
import {
  endOfMonth,
  endOfYear,
  getLocalTimeZone,
  parseDate,
  startOfMonth,
  startOfYear,
  today,
  type DateValue,
} from '@internationalized/date';

const DEFAULT_LOOKAHEAD_DAYS = 90;
const MAX_LOOKAHEAD_DAYS = 731;
const DEFAULT_WEEK_STARTS_ON = 1;
const DEFAULT_FIXED_DAYS = 5;
const PREVIEW_WINDOW_START_HOUR = 9;
const PREVIEW_WINDOW_END_HOUR = 17;

export interface DayAvailabilityOptions {
  calendarFormId: Ref<string | undefined>;
  previewMode: Ref<boolean>;
  lookaheadDays?: Ref<number>;
}

export interface SpanInfo {
  scheduledDays: AvailabilityDayDto[];
  selectable: boolean;
  startISO: string | null;
  endISO: string | null;
}

export interface DayAvailabilityState {
  isLoadingDays: Readonly<Ref<boolean>>;
  fetchError: Readonly<Ref<UserFacingError | null>>;
  externalDataDegraded: Readonly<Ref<boolean>>;
  days: Readonly<Ref<ReadonlyMap<string, AvailabilityDayDto>>>;
  fetchDayAvailability: () => Promise<void>;
  setPreviewDays: () => void;
  clearDays: () => void;
  spanInfo: (startDate: string, endDate: string) => SpanInfo;
}

export function spanBoundsFor(
  date: DateValue,
  config: DateRangeSelectConfig,
): [DateValue, DateValue] {
  const mode = config.spanMode ?? DateRangeSpanMode.UNIT;

  if (mode === DateRangeSpanMode.FIXED) {
    const days = Math.max(1, config.fixedDays ?? DEFAULT_FIXED_DAYS);
    return [date, date.add({ days: days - 1 })];
  }

  const unit = config.unit ?? DateRangeUnit.WEEK;

  if (unit === DateRangeUnit.MONTH) {
    return [startOfMonth(date), endOfMonth(date)];
  }
  if (unit === DateRangeUnit.YEAR) {
    return [startOfYear(date), endOfYear(date)];
  }

  const weekStartsOn = config.weekStartsOn ?? DEFAULT_WEEK_STARTS_ON;
  const jsDay = date.toDate(getLocalTimeZone()).getDay();
  const offset = (jsDay - weekStartsOn + 7) % 7;
  const weekStart = date.subtract({ days: offset });
  return [weekStart, weekStart.add({ days: 6 })];
}

export function useDayAvailability(options: DayAvailabilityOptions): DayAvailabilityState {
  const { t } = useI18n();
  const { getDayAvailability } = useBookingApi();

  const isLoadingDays = ref(false);
  const fetchError = ref<UserFacingError | null>(null);
  const externalDataDegraded = ref(false);
  const days = shallowRef<Map<string, AvailabilityDayDto>>(new Map());
  const spanCache = new Map<string, SpanInfo>();

  function clampedLookahead(): number {
    return Math.min(options.lookaheadDays?.value ?? DEFAULT_LOOKAHEAD_DAYS, MAX_LOOKAHEAD_DAYS);
  }

  function setDays(entries: AvailabilityDayDto[]) {
    days.value = new Map(entries.map((day) => [day.date, day]));
    spanCache.clear();
    externalDataDegraded.value = false;
  }

  function clearDays() {
    setDays([]);
  }

  function spanInfo(startDate: string, endDate: string): SpanInfo {
    const cacheKey = `${startDate}:${endDate}`;
    const cached = spanCache.get(cacheKey);
    if (cached) return cached;

    const scheduledDays: AvailabilityDayDto[] = [];
    let current: DateValue = parseDate(startDate);
    const end = parseDate(endDate);
    let hasUncoveredDay = false;
    let isFullyLoaded = true;

    while (current.compare(end) <= 0) {
      const day = days.value.get(formatCalendarDate(current));
      if (!day) {
        isFullyLoaded = false;
      } else if (day.hasSchedule) {
        scheduledDays.push(day);
      } else {
        hasUncoveredDay = true;
      }
      current = current.add({ days: 1 });
    }

    const selectable =
      isFullyLoaded &&
      !hasUncoveredDay &&
      scheduledDays.length > 0 &&
      scheduledDays.every((day) => day.available) &&
      scheduledDays[0]!.startAllowed;

    const info: SpanInfo = {
      scheduledDays,
      selectable,
      startISO: scheduledDays[0]?.windowStart ?? null,
      endISO: scheduledDays[scheduledDays.length - 1]?.windowEnd ?? null,
    };

    spanCache.set(cacheKey, info);
    return info;
  }

  async function fetchDayAvailability(): Promise<void> {
    if (!options.calendarFormId.value || options.previewMode.value) return;

    isLoadingDays.value = true;
    fetchError.value = null;

    try {
      const todayDate = today(getLocalTimeZone());
      const response = await getDayAvailability(options.calendarFormId.value, {
        startDate: formatCalendarDate(todayDate),
        endDate: formatCalendarDate(todayDate.add({ days: clampedLookahead() })),
      });

      setDays(response.days);
      externalDataDegraded.value = response.externalDataDegraded === true;
    } catch {
      fetchError.value = {
        message: t('forms.render.templates.dateRangeSelect.fetchError'),
        retryable: true,
      };
    } finally {
      isLoadingDays.value = false;
    }
  }

  function setPreviewDays() {
    const todayDate = today(getLocalTimeZone());
    const lookahead = clampedLookahead();
    const entries: AvailabilityDayDto[] = [];

    for (let i = 0; i <= lookahead; i++) {
      const date = todayDate.add({ days: i });
      const jsDate = date.toDate(getLocalTimeZone());
      const jsDay = jsDate.getDay();
      const isWeekday = jsDay >= 1 && jsDay <= 5;

      const windowStart = new Date(jsDate);
      windowStart.setHours(PREVIEW_WINDOW_START_HOUR, 0, 0, 0);
      const windowEnd = new Date(jsDate);
      windowEnd.setHours(PREVIEW_WINDOW_END_HOUR, 0, 0, 0);

      entries.push({
        date: formatCalendarDate(date),
        hasSchedule: isWeekday,
        available: isWeekday,
        startAllowed: isWeekday && i > 0,
        windowStart: isWeekday ? windowStart.toISOString() : null,
        windowEnd: isWeekday ? windowEnd.toISOString() : null,
      });
    }

    setDays(entries);
  }

  return {
    isLoadingDays: readonly(isLoadingDays),
    fetchError: readonly(fetchError),
    externalDataDegraded: readonly(externalDataDegraded),
    days: readonly(days),
    fetchDayAvailability,
    setPreviewDays,
    clearDays,
    spanInfo,
  };
}
