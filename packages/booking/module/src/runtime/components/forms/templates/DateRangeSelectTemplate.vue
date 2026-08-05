<script setup lang="ts">
import {
  type FormField,
  type TemplateComponentProps,
  type DateRangeSelectConfig,
  DateRangeSpanMode,
  DateRangeUnit,
  useI18n,
  useFormatters,
  useBooking,
  useDayAvailability,
  spanBoundsFor,
  computed,
  ref,
  shallowRef,
  watch,
  TemplateFieldId,
  formatCalendarDate,
  onMounted,
} from '#imports';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { getLocalTimeZone, parseDate, today } from '@internationalized/date';
import { CalendarRoot, useDateFormatter } from 'reka-ui';
import { createYear, createYearRange, toDate } from 'reka-ui/date';
import type { DateRange, DateValue } from 'reka-ui';

const props = defineProps<TemplateComponentProps>();

const emit = defineEmits<{
  'update:value': [fieldId: string, value: unknown];
}>();

const { t, locale } = useI18n();
const { formatDateRange, isoToLocalDateString } = useFormatters();

const booking = props.previewMode ? null : useBooking();

function isLocked(fieldId: string): boolean {
  return booking?.isFieldLocked(fieldId) ?? false;
}

const isRangeLocked = computed(
  () => isLocked(TemplateFieldId.START_TIME) || isLocked(TemplateFieldId.DATE),
);
const hasPresetRange = computed(
  () => !!(props.values[TemplateFieldId.START_TIME] as string | undefined),
);

const templateConfig = computed(() => (props.step.templateConfig ?? {}) as DateRangeSelectConfig);
const spanMode = computed(() => templateConfig.value.spanMode ?? DateRangeSpanMode.UNIT);
const spanUnit = computed(() => templateConfig.value.unit ?? DateRangeUnit.WEEK);
const fixedDays = computed(() => Math.max(1, templateConfig.value.fixedDays ?? 5));
const minDays = computed(() => Math.max(1, templateConfig.value.minDays ?? 1));
const maxDays = computed(() => templateConfig.value.maxDays ?? null);
const weekStartsOn = computed(
  () => ((templateConfig.value.weekStartsOn ?? 1) % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6,
);

const isSnapMode = computed(() => spanMode.value !== DateRangeSpanMode.FLEXIBLE);

const defaultLookaheadDays = computed(() => {
  if (spanMode.value === DateRangeSpanMode.UNIT) {
    if (spanUnit.value === DateRangeUnit.MONTH) return 365;
    if (spanUnit.value === DateRangeUnit.YEAR) return 731;
  }
  return 90;
});
const lookaheadDaysRef = computed(
  () => templateConfig.value.lookaheadDays ?? defaultLookaheadDays.value,
);

const calendarFormIdRef = computed(() => props.calendarFormId);
const previewModeRef = computed(() => !!props.previewMode);

const { isLoadingDays, fetchError, days, fetchDayAvailability, setPreviewDays, spanInfo } =
  useDayAvailability({
    calendarFormId: calendarFormIdRef,
    previewMode: previewModeRef,
    lookaheadDays: lookaheadDaysRef,
  });

const dateField = computed(() =>
  props.step.fields?.find((f: FormField) => f.id === TemplateFieldId.DATE),
);
const dateLabel = computed(
  () => dateField.value?.label ?? t('forms.render.templates.dateRangeSelect.dateLabel'),
);

interface SpanRange {
  start: DateValue;
  end: DateValue;
}

const selectedSpan = shallowRef<SpanRange | null>(null);
const hoveredSpan = shallowRef<SpanRange | null>(null);
const rangeModel = shallowRef<DateRange>({ start: undefined, end: undefined });
const pendingStart = shallowRef<DateValue | undefined>(undefined);
const rangeError = ref('');

const calendarPlaceholder = ref<DateValue>(today(getLocalTimeZone()));
const todayDate = today(getLocalTimeZone());
const formatter = useDateFormatter(locale.value ?? 'en');

const yearRange = computed(() =>
  createYearRange({
    start: calendarPlaceholder.value.cycle('year', -1),
    end: calendarPlaceholder.value.cycle('year', 5),
  }),
);

const selectedStartTime = computed(
  () => props.values[TemplateFieldId.START_TIME] as string | undefined,
);
const selectedEndTime = computed(
  () => props.values[TemplateFieldId.END_TIME] as string | undefined,
);
const hasSelection = computed(() => !!selectedStartTime.value && !!selectedEndTime.value);

const instructionText = computed(() => {
  if (spanMode.value === DateRangeSpanMode.UNIT) {
    return t('forms.render.templates.dateRangeSelect.unitHint.' + spanUnit.value);
  }
  if (spanMode.value === DateRangeSpanMode.FIXED) {
    return t('forms.render.templates.dateRangeSelect.fixedHint', { days: fixedDays.value });
  }
  if (pendingStart.value) {
    return t('forms.render.templates.dateRangeSelect.flexiblePickEnd');
  }
  if (maxDays.value) {
    return t('forms.render.templates.dateRangeSelect.flexibleHint', {
      min: minDays.value,
      max: maxDays.value,
    });
  }
  return t('forms.render.templates.dateRangeSelect.flexibleHintMin', { min: minDays.value });
});

const fieldErrors = computed(() => {
  if (rangeError.value) return [rangeError.value];
  const errors: string[] = [];
  if (props.errors?.start_time) errors.push(props.errors.start_time);
  else if (props.errors?.end_time) errors.push(props.errors.end_time);
  else if (props.errors?.date) errors.push(props.errors.date);
  return errors;
});

function inclusiveDayCount(start: DateValue, end: DateValue): number {
  const tz = getLocalTimeZone();
  const diffMs = end.toDate(tz).getTime() - start.toDate(tz).getTime();
  return Math.round(diffMs / 86_400_000) + 1;
}

function safeParseDateValue(dateStr: string): DateValue | undefined {
  try {
    return parseDate(dateStr);
  } catch {
    return undefined;
  }
}

const calendarMinValue = computed(() =>
  hasPresetRange.value ? undefined : today(getLocalTimeZone()),
);

const spanCache = new Map<string, SpanRange | null>();

watch([days, templateConfig], () => spanCache.clear());

function setPlaceholder(value: unknown) {
  calendarPlaceholder.value = value as DateValue;
}

function isSpanSelectable(start: DateValue, end: DateValue): boolean {
  return spanInfo(formatCalendarDate(start), formatCalendarDate(end)).selectable;
}

function resolveSpanContaining(date: DateValue): SpanRange | null {
  const [start, end] = spanBoundsFor(date, templateConfig.value);

  if (spanMode.value !== DateRangeSpanMode.FIXED) {
    return isSpanSelectable(start, end) ? { start, end } : null;
  }

  for (let offset = fixedDays.value - 1; offset >= 0; offset--) {
    const candidateStart = date.subtract({ days: offset });
    const candidateEnd = candidateStart.add({ days: fixedDays.value - 1 });
    if (isSpanSelectable(candidateStart, candidateEnd)) {
      return { start: candidateStart, end: candidateEnd };
    }
  }

  return null;
}

function selectableSpanFor(date: DateValue): SpanRange | null {
  const key = formatCalendarDate(date);
  if (spanCache.has(key)) return spanCache.get(key)!;

  const result = resolveSpanContaining(date);
  spanCache.set(key, result);
  return result;
}

function isWithinSpan(date: DateValue, range: SpanRange | null): boolean {
  if (!range) return false;
  return date.compare(range.start) >= 0 && date.compare(range.end) <= 0;
}

interface SpanCell {
  key: string;
  date: DateValue;
  label: number;
  outsideView: boolean;
  available: boolean;
  selected: boolean;
  hovered: boolean;
  active: boolean;
  isSpanStart: boolean;
  isSpanEnd: boolean;
  isToday: boolean;
}

function isFlexibleDayFree(date: DateValue): boolean {
  const day = days.value.get(formatCalendarDate(date));
  return !!day?.hasSchedule && day.available;
}

function isFlexibleDayAvailable(date: DateValue): boolean {
  const start = pendingStart.value;
  if (!start) {
    const day = days.value.get(formatCalendarDate(date));
    return !!day?.hasSchedule && day.available && day.startAllowed;
  }

  if (!isFlexibleDayFree(date)) return false;

  const count = inclusiveDayCount(...orderedTuple(start, date));
  if (count < minDays.value) return false;
  if (maxDays.value && count > maxDays.value) return false;

  return isFlexibleStretchFree(start, date);
}

function orderedTuple(a: DateValue, b: DateValue): [DateValue, DateValue] {
  return a.compare(b) <= 0 ? [a, b] : [b, a];
}

function orderedRange(a: DateValue, b: DateValue): SpanRange {
  const [start, end] = orderedTuple(a, b);
  return { start, end };
}

function isFlexibleStretchFree(a: DateValue, b: DateValue): boolean {
  const [start, end] = orderedTuple(a, b);
  for (let cursor = start; cursor.compare(end) <= 0; cursor = cursor.add({ days: 1 })) {
    if (!isFlexibleDayFree(cursor)) return false;
  }
  return true;
}

function buildCell(date: DateValue, monthValue: DateValue): SpanCell {
  const outsideView = date.month !== monthValue.month;
  const available = outsideView
    ? false
    : isSnapMode.value
      ? !!selectableSpanFor(date)
      : isFlexibleDayAvailable(date);
  const isAnchor = !!pendingStart.value && date.compare(pendingStart.value) === 0;
  const selected = isAnchor || isWithinSpan(date, selectedSpan.value);
  const hovered = !selected && isWithinSpan(date, hoveredSpan.value);
  const range = selectedSpan.value ?? hoveredSpan.value;
  const inRange = !!range && isWithinSpan(date, range);

  return {
    key: date.toString(),
    date,
    label: date.day,
    outsideView,
    available: available || isAnchor,
    selected,
    hovered,
    active: selected || hovered,
    isSpanStart: isAnchor || (inRange && date.compare(range!.start) === 0),
    isSpanEnd: isAnchor || (inRange && date.compare(range!.end) === 0),
    isToday: date.compare(todayDate) === 0,
  };
}

function buildWeek(weekDates: DateValue[], monthValue: DateValue): SpanCell[] {
  return weekDates.map((date) => buildCell(date, monthValue));
}

function handleCellEnter(cell: SpanCell) {
  if (props.disabled || isRangeLocked.value) return;

  if (isSnapMode.value) {
    hoveredSpan.value = cell.available ? selectableSpanFor(cell.date) : null;
    return;
  }

  const start = pendingStart.value;
  if (!start) {
    hoveredSpan.value = cell.available ? { start: cell.date, end: cell.date } : null;
    return;
  }

  hoveredSpan.value = cell.available ? orderedRange(start, cell.date) : null;
}

function handleCellLeave() {
  hoveredSpan.value = null;
}

function handleCellClick(cell: SpanCell) {
  if (props.disabled || isRangeLocked.value || !cell.available) return;

  if (isSnapMode.value) {
    const span = selectableSpanFor(cell.date);
    if (span) applySpan(span.start, span.end);
    return;
  }

  handleFlexibleClick(cell.date);
}

function handleFlexibleClick(date: DateValue) {
  const start = pendingStart.value;

  if (!start) {
    rangeError.value = '';
    selectedSpan.value = null;
    pendingStart.value = date;
    rangeModel.value = { start: date, end: undefined };
    hoveredSpan.value = null;
    if (hasSelection.value) clearRangeFields();
    return;
  }

  if (date.compare(start) === 0 && minDays.value > 1) {
    pendingStart.value = undefined;
    hoveredSpan.value = null;
    rangeModel.value = { start: undefined, end: undefined };
    return;
  }

  const { start: from, end: to } = orderedRange(start, date);
  handleRangeModelChange({ start: from, end: to });
}

function clearRangeFields() {
  emit('update:value', TemplateFieldId.DATE, '');
  emit('update:value', TemplateFieldId.START_TIME, '');
  emit('update:value', TemplateFieldId.END_TIME, '');
}

function clearSelection() {
  selectedSpan.value = null;
  hoveredSpan.value = null;
  rangeModel.value = { start: undefined, end: undefined };
  pendingStart.value = undefined;
  clearRangeFields();
}

function applySpan(start: DateValue, end: DateValue): boolean {
  const info = spanInfo(formatCalendarDate(start), formatCalendarDate(end));
  if (!info.selectable || !info.startISO || !info.endISO) {
    rangeError.value = t('forms.render.templates.dateRangeSelect.noSpanAvailable');
    return false;
  }

  rangeError.value = '';
  selectedSpan.value = { start, end };
  hoveredSpan.value = null;
  rangeModel.value = { start, end };
  pendingStart.value = undefined;
  emit('update:value', TemplateFieldId.DATE, formatDateRange(info.startISO, info.endISO));
  emit('update:value', TemplateFieldId.START_TIME, info.startISO);
  emit('update:value', TemplateFieldId.END_TIME, info.endISO);
  return true;
}

function handleRangeModelChange(range: DateRange) {
  if (isRangeLocked.value || isSnapMode.value) return;

  if (!range.start || !range.end) {
    pendingStart.value = range.start;
    rangeModel.value = range;
    return;
  }

  const count = inclusiveDayCount(range.start, range.end);
  if (count < minDays.value) {
    rangeError.value = t('forms.render.templates.dateRangeSelect.minDaysError', {
      min: minDays.value,
    });
    clearSelection();
    return;
  }
  if (maxDays.value && count > maxDays.value) {
    rangeError.value = t('forms.render.templates.dateRangeSelect.maxDaysError', {
      max: maxDays.value,
    });
    clearSelection();
    return;
  }

  if (!applySpan(range.start, range.end)) {
    rangeModel.value = { start: undefined, end: undefined };
    pendingStart.value = undefined;
  }
}

function restoreFromValues() {
  if (!selectedStartTime.value || !selectedEndTime.value) return;
  const start = safeParseDateValue(isoToLocalDateString(selectedStartTime.value));
  const end = safeParseDateValue(isoToLocalDateString(selectedEndTime.value));
  if (start && end) {
    rangeModel.value = { start, end };
    selectedSpan.value = { start, end };
    calendarPlaceholder.value = start;
  }
}

const restoredSpanValidated = ref(false);

function validateRestoredSpan() {
  if (restoredSpanValidated.value || days.value.size === 0) return;
  restoredSpanValidated.value = true;

  if (!rangeModel.value.start || !rangeModel.value.end || !hasSelection.value) return;
  if (isRangeLocked.value) return;

  const info = spanInfo(
    formatCalendarDate(rangeModel.value.start),
    formatCalendarDate(rangeModel.value.end),
  );

  if (!info.selectable && booking) {
    booking.forceSetValue(TemplateFieldId.DATE, '');
    booking.forceSetValue(TemplateFieldId.START_TIME, '');
    booking.forceSetValue(TemplateFieldId.END_TIME, '');
    rangeModel.value = { start: undefined, end: undefined };
    selectedSpan.value = null;
    rangeError.value = t('forms.render.templates.dateRangeSelect.spanNoLongerAvailable');
  }
}

watch(days, () => validateRestoredSpan());

watch(
  () => [props.values[TemplateFieldId.START_TIME], props.values[TemplateFieldId.END_TIME]],
  ([startTime, endTime]) => {
    if (pendingStart.value) return;
    if (!startTime && !endTime && (rangeModel.value.start || rangeModel.value.end)) {
      rangeModel.value = { start: undefined, end: undefined };
      selectedSpan.value = null;
    }
  },
);

onMounted(() => {
  restoreFromValues();

  if (props.previewMode) {
    setPreviewDays();
  } else if (props.calendarFormId) {
    fetchDayAvailability();
  }
});
</script>

<template>
  <div class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">
        {{ step.title || t('forms.render.templates.dateRangeSelect.title') }}
      </h2>
      <p v-if="step.description" class="text-muted-foreground">
        {{ step.description }}
      </p>
    </header>

    <form @submit.prevent>
      <div class="flex w-full flex-col space-y-2">
        <label class="text-base font-medium">{{ dateLabel }}</label>
        <p class="text-muted-foreground text-sm">{{ instructionText }}</p>

        <div
          class="relative rounded-lg border"
          :class="[
            { 'border-destructive': fieldErrors.length > 0 },
            isRangeLocked ? 'pointer-events-none opacity-60' : '',
          ]"
          aria-live="polite"
        >
          <div v-if="isLoadingDays" class="flex min-h-80 items-center justify-center" role="status">
            <div class="border-primary h-8 w-8 animate-spin rounded-full border-b-2" />
          </div>

          <div
            v-else-if="fetchError"
            class="text-destructive flex min-h-80 flex-col items-center justify-center px-4 text-center"
          >
            <p>{{ fetchError.message }}</p>
            <Button variant="outline" size="sm" class="mt-2" @click="fetchDayAvailability">
              {{ t('forms.render.templates.dateRangeSelect.retry') }}
            </Button>
          </div>

          <CalendarRoot
            v-else
            v-slot="{ grid, weekDays, date }"
            :placeholder="calendarPlaceholder as never"
            :locale="locale"
            :week-starts-on="weekStartsOn"
            :min-value="calendarMinValue"
            :disabled="disabled"
            class="w-full p-3"
            @update:placeholder="setPlaceholder"
          >
            <div class="relative flex w-full items-center justify-center pt-1 pb-2">
              <button
                type="button"
                class="hover:bg-accent absolute left-1 inline-flex h-7 w-7 items-center justify-center rounded-md opacity-70 transition-opacity hover:opacity-100 disabled:pointer-events-none disabled:opacity-30"
                :disabled="disabled"
                :aria-label="t('forms.render.templates.dateRangeSelect.previousMonth')"
                @click="calendarPlaceholder = calendarPlaceholder.subtract({ months: 1 })"
              >
                <ChevronLeft class="h-4 w-4" />
              </button>

              <div class="flex items-center gap-1">
                <select
                  class="bg-background hover:bg-accent cursor-pointer rounded-md px-1 py-0.5 text-sm font-medium"
                  :value="date.month"
                  :disabled="disabled"
                  :aria-label="t('forms.render.templates.dateRangeSelect.month')"
                  @change="
                    (e: Event) =>
                      (calendarPlaceholder = calendarPlaceholder.set({
                        month: Number((e.target as HTMLSelectElement).value),
                      }))
                  "
                >
                  <option
                    v-for="month in createYear({ dateObj: date })"
                    :key="month.month"
                    :value="month.month"
                  >
                    {{ formatter.custom(toDate(month), { month: 'long' }) }}
                  </option>
                </select>
                <select
                  class="bg-background hover:bg-accent cursor-pointer rounded-md px-1 py-0.5 text-sm font-medium"
                  :value="date.year"
                  :disabled="disabled"
                  :aria-label="t('forms.render.templates.dateRangeSelect.year')"
                  @change="
                    (e: Event) =>
                      (calendarPlaceholder = calendarPlaceholder.set({
                        year: Number((e.target as HTMLSelectElement).value),
                      }))
                  "
                >
                  <option v-for="year in yearRange" :key="year.year" :value="year.year">
                    {{ formatter.custom(toDate(year), { year: 'numeric' }) }}
                  </option>
                </select>
              </div>

              <button
                type="button"
                class="hover:bg-accent absolute right-1 inline-flex h-7 w-7 items-center justify-center rounded-md opacity-70 transition-opacity hover:opacity-100 disabled:pointer-events-none disabled:opacity-30"
                :disabled="disabled"
                :aria-label="t('forms.render.templates.dateRangeSelect.nextMonth')"
                @click="calendarPlaceholder = calendarPlaceholder.add({ months: 1 })"
              >
                <ChevronRight class="h-4 w-4" />
              </button>
            </div>

            <div class="mt-2 flex w-full flex-col gap-y-4">
              <div v-for="month in grid" :key="month.value.toString()" class="w-full">
                <div class="mb-1 flex w-full">
                  <div
                    v-for="weekDay in weekDays"
                    :key="weekDay"
                    class="text-muted-foreground flex-1 text-center text-[0.8rem] font-normal"
                  >
                    {{ weekDay }}
                  </div>
                </div>

                <div
                  v-for="(weekDates, rowIndex) in month.rows"
                  :key="`week-${rowIndex}`"
                  class="mt-1 flex w-full"
                  @mouseleave="handleCellLeave"
                >
                  <div
                    v-for="cell in buildWeek(weekDates, month.value)"
                    :key="cell.key"
                    class="relative flex-1"
                    :class="[
                      cell.selected ? 'bg-primary/15' : '',
                      cell.hovered ? 'bg-accent' : '',
                      cell.active && cell.isSpanStart ? 'rounded-l-md' : '',
                      cell.active && cell.isSpanEnd ? 'rounded-r-md' : '',
                    ]"
                  >
                    <button
                      type="button"
                      class="relative flex h-9 w-full items-center justify-center rounded-md text-sm transition-colors md:h-10"
                      :class="[
                        cell.outsideView || !cell.available
                          ? 'text-muted-foreground/40 pointer-events-none'
                          : 'cursor-pointer',
                        cell.available && !cell.active ? 'hover:bg-accent/60' : '',
                        cell.isToday && !cell.selected ? 'bg-accent text-accent-foreground' : '',
                        cell.selected ? 'text-foreground font-medium' : '',
                        cell.selected && (cell.isSpanStart || cell.isSpanEnd)
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : '',
                      ]"
                      :disabled="disabled || !cell.available"
                      :aria-pressed="cell.selected"
                      @mouseenter="handleCellEnter(cell)"
                      @focus="handleCellEnter(cell)"
                      @click="handleCellClick(cell)"
                    >
                      {{ cell.label }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </CalendarRoot>
        </div>

        <p v-if="fieldErrors.length > 0" class="text-destructive text-sm">
          {{ fieldErrors[0] }}
        </p>
      </div>
    </form>
  </div>
</template>
