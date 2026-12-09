<script setup lang="ts">
import {
  type FieldOption,
  type FormField,
  type AvailabilitySlotDto,
  type TemplateComponentProps,
  type DateTimeSelectConfig,
  useI18n,
  useFormatters,
  useBooking,
  computed,
  ref,
  watch,
  TemplateFieldId,
  useAvailability,
  formatCalendarDate,
  onMounted,
} from '#imports';
import { Clock } from 'lucide-vue-next';
import { getLocalTimeZone, parseDate, today } from '@internationalized/date';
import type { DateValue } from 'reka-ui';

const DEFAULT_DURATION_VALUES = [15, 30, 45, 60, 90, 120];

const props = defineProps<TemplateComponentProps>();

const emit = defineEmits<{
  'update:value': [fieldId: string, value: unknown];
}>();

const { t, locale } = useI18n();
const { formatTime, formatDateShort, isoToLocalDateString } = useFormatters();

const booking = props.previewMode ? null : useBooking();

function isLocked(fieldId: string): boolean {
  return booking?.isFieldLocked(fieldId) ?? false;
}

const isDurationLocked = computed(() => isLocked(TemplateFieldId.DURATION));
const isDateLocked = computed(
  () => isLocked(TemplateFieldId.DATE) || isLocked(TemplateFieldId.START_TIME),
);
const isTimeLocked = computed(
  () => isLocked(TemplateFieldId.START_TIME) || isLocked(TemplateFieldId.TIME),
);
const hasPresetDate = computed(() => !!(props.values[TemplateFieldId.DATE] as string | undefined));

const selectedCalendarDate = ref('');

const dateField = computed(() =>
  props.step.fields?.find((f: FormField) => f.id === TemplateFieldId.DATE),
);
const timeField = computed(() =>
  props.step.fields?.find((f: FormField) => f.id === TemplateFieldId.TIME),
);
const durationField = computed(() =>
  props.step.fields?.find((f: FormField) => f.id === TemplateFieldId.DURATION),
);

const dateLabel = computed(
  () => dateField.value?.label ?? t('forms.render.templates.dateTimeSelect.dateLabel'),
);
const timeSlotsLabel = computed(
  () => timeField.value?.label ?? t('forms.render.templates.dateTimeSelect.timeLabel'),
);
const durationLabel = computed(
  () => durationField.value?.label ?? t('forms.render.templates.dateTimeSelect.durationLabel'),
);

function formatDurationLabel(minutes: number): string {
  if (minutes < 60) return t('forms.render.templates.summary.duration.minutes', { count: minutes });
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return t('forms.render.templates.summary.duration.hours', { count: hours });
  return t('forms.render.templates.summary.duration.hoursAndMinutes', { hours, minutes: mins });
}

const defaultDurationOptions = computed<FieldOption[]>(() =>
  DEFAULT_DURATION_VALUES.map((min) => ({
    value: String(min),
    label: formatDurationLabel(min),
  })),
);

const durationOptions = computed<FieldOption[]>(
  () => durationField.value?.options ?? defaultDurationOptions.value,
);

const defaultDuration = computed(() => {
  const defaultVal = durationField.value?.defaultValue;
  if (typeof defaultVal === 'string') return Number(defaultVal);
  if (typeof defaultVal === 'number') return defaultVal;
  return undefined;
});

const currentDuration = computed(() => {
  const val = props.values[TemplateFieldId.DURATION];
  if (val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
});
const selectedDuration = computed(() => currentDuration.value ?? defaultDuration.value ?? null);

const selectedDate = computed(() => {
  const startTime = props.values[TemplateFieldId.START_TIME] as string | undefined;
  if (startTime) return isoToLocalDateString(startTime);
  const dateValue = props.values[TemplateFieldId.DATE] as string | undefined;
  if (dateValue) return dateValue;
  return selectedCalendarDate.value;
});

const needsDurationSelection = computed(() => durationOptions.value.length > 1);

const calendarFormIdRef = computed(() => props.calendarFormId);
const availabilitySourceRef = computed(() => props.availabilitySource);
const previewModeRef = computed(() => !!props.previewMode);
const selectedDurationRef = computed(() => selectedDuration.value);
const templateConfig = computed(
  () => props.step.templateConfig as DateTimeSelectConfig | undefined,
);
const lookaheadDaysRef = computed(() => templateConfig.value?.lookaheadDays ?? 30);
const previewHoursStartRef = computed(() => templateConfig.value?.workingHoursStart ?? 9);
const previewHoursEndRef = computed(() => templateConfig.value?.workingHoursEnd ?? 17);

const {
  isLoadingSlots,
  fetchError,
  availableSlots,
  fetchAvailability,
  clearSlots,
  setPreviewSlots,
} = useAvailability({
  calendarFormId: calendarFormIdRef,
  source: availabilitySourceRef,
  previewMode: previewModeRef,
  selectedDuration: selectedDurationRef,
  selectedCalendarDate,
  lookaheadDays: lookaheadDaysRef,
  previewHoursStart: previewHoursStartRef,
  previewHoursEnd: previewHoursEndRef,
});

const slotsForSelectedDate = computed(() => {
  if (!selectedDate.value) return [];
  return availableSlots.value.filter(
    (slot) => isoToLocalDateString(slot.start) === selectedDate.value,
  );
});

const datesWithSlots = computed(() => {
  const dates = new Set<string>();
  availableSlots.value.forEach((slot) => dates.add(isoToLocalDateString(slot.start)));
  return dates;
});

const canShowNoSlotsMessage = computed(() => {
  return selectedDate.value && (!needsDurationSelection.value || selectedDuration.value);
});

const selectedTimeSlot = computed(() => {
  const startTime = props.values[TemplateFieldId.START_TIME] as string | undefined;
  if (!startTime) return undefined;
  return availableSlots.value.find((slot) => slot.start === startTime);
});

const durationErrors = computed(() => {
  if (props.errors?.duration) return [props.errors.duration];
  if (needsDurationSelection.value && !selectedDuration.value && props.errors?.start_time) {
    return [props.errors.start_time];
  }
  return [];
});

const dateErrors = computed(() => {
  const durationOk = !needsDurationSelection.value || selectedDuration.value;
  if (durationOk && !selectedDate.value && props.errors?.start_time) {
    return [props.errors.start_time];
  }
  return [];
});

const timeSlotErrors = computed(() => {
  if (selectedDate.value) {
    if (props.errors?.start_time) return [props.errors.start_time];
    if (props.errors?.end_time) return [props.errors.end_time];
  }
  return [];
});

function safeParseDateValue(dateStr: string | undefined): DateValue | undefined {
  if (!dateStr) return undefined;
  try {
    return parseDate(dateStr);
  } catch {
    return undefined;
  }
}

const calendarPlaceholder = computed(
  () =>
    safeParseDateValue(props.values[TemplateFieldId.DATE] as string | undefined) ??
    today(getLocalTimeZone()),
);

const calendarModelValue = computed(() => safeParseDateValue(selectedDate.value));

const calendarMinValue = computed(() =>
  hasPresetDate.value ? undefined : today(getLocalTimeZone()),
);

function isDateDisabled(date: DateValue): boolean {
  if (props.previewMode) return false;
  const todayDate = today(getLocalTimeZone());
  if (date.compare(todayDate) < 0) return true;
  return !datesWithSlots.value.has(formatCalendarDate(date));
}

function clearTimeFields() {
  emit('update:value', TemplateFieldId.DATE, '');
  emit('update:value', TemplateFieldId.TIME, '');
  emit('update:value', TemplateFieldId.START_TIME, '');
  emit('update:value', TemplateFieldId.END_TIME, '');
}

function handleDateChange(newDate: DateValue | undefined) {
  if (isDateLocked.value) return;
  if (!newDate) {
    selectedCalendarDate.value = '';
    if (props.previewMode) clearSlots();
    clearTimeFields();
    return;
  }

  const dateStr = formatCalendarDate(newDate);

  if (dateStr === selectedCalendarDate.value || dateStr === selectedDate.value) {
    selectedCalendarDate.value = '';
    if (props.previewMode) clearSlots();
    clearTimeFields();
    return;
  }

  selectedCalendarDate.value = dateStr;
  emit('update:value', TemplateFieldId.DATE, dateStr);
  emit('update:value', TemplateFieldId.TIME, '');
  emit('update:value', TemplateFieldId.START_TIME, '');
  emit('update:value', TemplateFieldId.END_TIME, '');

  if (props.previewMode && selectedDuration.value) {
    setPreviewSlots(dateStr, selectedDuration.value);
  }
}

function updateDuration(value: string) {
  const numValue = Number(value);

  if (selectedDuration.value === numValue) {
    if (!isDateLocked.value) {
      selectedCalendarDate.value = '';
      clearTimeFields();
    }
    if (props.previewMode) clearSlots();
    emit('update:value', TemplateFieldId.DURATION, null);
    return;
  }

  if (!isDateLocked.value) {
    selectedCalendarDate.value = '';
    clearTimeFields();
  }
  emit('update:value', TemplateFieldId.DURATION, numValue);
}

function selectTimeSlot(slot: AvailabilitySlotDto) {
  const dateStr = isoToLocalDateString(slot.start);
  const timeStr = formatTime(slot.start);
  emit('update:value', TemplateFieldId.DATE, dateStr);
  emit('update:value', TemplateFieldId.TIME, timeStr);
  emit('update:value', TemplateFieldId.START_TIME, slot.start);
  emit('update:value', TemplateFieldId.END_TIME, slot.end);
}

const presetSlotApplied = ref(false);

function tryAutoSelectPresetSlot(slots: readonly AvailabilitySlotDto[]) {
  if (presetSlotApplied.value || slots.length === 0 || !booking) return;
  presetSlotApplied.value = true;

  if (selectedTimeSlot.value) return;

  const presetStartTime = props.values[TemplateFieldId.START_TIME] as string | undefined;
  const presetTime = props.values[TemplateFieldId.TIME] as string | undefined;
  if (!presetStartTime && !presetTime) return;

  const presetDate = props.values[TemplateFieldId.DATE] as string | undefined;
  const candidates = presetDate
    ? slots.filter((s) => isoToLocalDateString(s.start) === presetDate)
    : slots;

  const match =
    (presetStartTime && candidates.find((s) => s.start === presetStartTime)) ||
    (presetTime && candidates.find((s) => formatTime(s.start) === presetTime));

  if (!match) return;

  if (!presetDate) {
    booking.forceSetValue(TemplateFieldId.DATE, isoToLocalDateString(match.start));
  }
  booking.forceSetValue(TemplateFieldId.TIME, formatTime(match.start));
  booking.forceSetValue(TemplateFieldId.START_TIME, match.start);
  booking.forceSetValue(TemplateFieldId.END_TIME, match.end);
}

watch(availableSlots, (slots) => tryAutoSelectPresetSlot(slots));

function applyDefaultDuration() {
  if (defaultDuration.value === undefined) return;
  if (booking) {
    booking.forceSetValue(TemplateFieldId.DURATION, defaultDuration.value);
  } else {
    emit('update:value', TemplateFieldId.DURATION, defaultDuration.value);
  }
}

watch(
  () => [
    props.values[TemplateFieldId.DATE],
    props.values[TemplateFieldId.START_TIME],
    props.values[TemplateFieldId.TIME],
    props.values[TemplateFieldId.DURATION],
  ],
  ([date, startTime, time, duration]) => {
    if (!date && !startTime && !time && (duration === null || duration === undefined)) {
      selectedCalendarDate.value = '';
      presetSlotApplied.value = false;
      applyDefaultDuration();
    }
  },
);

onMounted(() => {
  if (currentDuration.value === null) {
    applyDefaultDuration();
  }

  const presetStartTime = props.values[TemplateFieldId.START_TIME] as string | undefined;
  const presetDate = props.values[TemplateFieldId.DATE] as string | undefined;
  if (presetStartTime) {
    selectedCalendarDate.value = isoToLocalDateString(presetStartTime);
  } else if (presetDate) {
    selectedCalendarDate.value = presetDate;
  }

  if (!props.previewMode && (props.availabilitySource || props.calendarFormId)) {
    fetchAvailability();
  }
});
</script>

<template>
  <div class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">
        {{ step.title || t('forms.render.templates.dateTimeSelect.title') }}
      </h2>
      <p v-if="step.description" class="text-muted-foreground">
        {{ step.description }}
      </p>
    </header>

    <form @submit.prevent>
      <div class="space-y-6">
        <div v-if="durationOptions.length > 1" class="space-y-2">
          <label class="text-base font-medium">
            {{ durationLabel }}
          </label>
          <div
            class="flex w-full flex-row gap-2 overflow-x-auto rounded-lg border p-2"
            :class="{ 'border-destructive': durationErrors.length > 0 }"
          >
            <Button
              v-for="option in durationOptions"
              :key="option.value"
              :variant="selectedDuration === Number(option.value) ? 'default' : 'outline'"
              type="button"
              class="flex-1 justify-center"
              :disabled="disabled || isDurationLocked"
              @click="updateDuration(option.value)"
            >
              {{ option.label }}
            </Button>
          </div>
          <p v-if="durationErrors.length > 0" class="text-destructive text-sm">
            {{ durationErrors[0] }}
          </p>
        </div>

        <div class="flex flex-col gap-3 md:flex-row md:items-start">
          <div class="flex flex-1">
            <div class="flex w-full flex-col space-y-2">
              <label class="text-base font-medium">{{ dateLabel }}</label>
              <div
                class="rounded-lg border"
                :class="[
                  { 'border-destructive': dateErrors.length > 0 },
                  isDateLocked ? 'pointer-events-none opacity-60' : '',
                ]"
              >
                <Calendar
                  :default-placeholder="calendarPlaceholder"
                  :model-value="calendarModelValue"
                  :locale="locale"
                  :week-starts-on="1"
                  class="w-full"
                  :disabled="disabled"
                  :is-date-disabled="isDateLocked ? undefined : isDateDisabled"
                  :min-value="calendarMinValue"
                  :prevent-deselect="true"
                  layout="month-and-year"
                  @update:model-value="handleDateChange"
                />
              </div>
              <p v-if="dateErrors.length > 0" class="text-destructive text-sm">
                {{ dateErrors[0] }}
              </p>
            </div>
          </div>

          <div class="flex min-h-80 flex-1 md:min-h-0 md:self-stretch">
            <div class="flex w-full flex-col">
              <label class="text-base font-medium">
                {{ timeSlotsLabel }}
                <span v-if="selectedDate" class="text-muted-foreground ml-2 text-sm">
                  {{ formatDateShort(selectedDate) }}
                </span>
              </label>
              <div
                class="relative mt-2 flex min-h-0 flex-1 flex-col rounded-lg border p-4"
                :class="{ 'border-destructive': timeSlotErrors.length > 0 }"
                aria-live="polite"
              >
                <div
                  v-if="isLoadingSlots"
                  class="flex h-full items-center justify-center"
                  role="status"
                >
                  <div class="border-primary h-8 w-8 animate-spin rounded-full border-b-2" />
                </div>

                <div
                  v-else-if="fetchError"
                  class="text-destructive absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
                >
                  <p>{{ fetchError.message }}</p>
                  <Button variant="outline" size="sm" class="mt-2" @click="fetchAvailability">
                    {{ t('forms.render.templates.dateTimeSelect.retry') }}
                  </Button>
                </div>

                <div
                  v-else-if="slotsForSelectedDate.length > 0"
                  class="absolute inset-4 space-y-2 overflow-y-auto"
                >
                  <Button
                    v-for="slot in slotsForSelectedDate"
                    :key="slot.start"
                    :variant="selectedTimeSlot?.start === slot.start ? 'default' : 'outline'"
                    type="button"
                    class="w-full justify-start"
                    :disabled="disabled || isTimeLocked"
                    @click="selectTimeSlot(slot)"
                  >
                    {{ formatTime(slot.start) }} - {{ formatTime(slot.end) }}
                  </Button>
                </div>

                <div
                  v-else
                  class="text-muted-foreground absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
                >
                  <Clock class="mb-3 h-12 w-12 opacity-50" />
                  <p v-if="previewMode && needsDurationSelection && !selectedDuration">
                    {{ t('forms.render.templates.dateTimeSelect.selectDuration') }}
                  </p>
                  <p v-else-if="previewMode && !selectedDate">
                    {{ t('forms.render.templates.dateTimeSelect.selectDate') }}
                  </p>
                  <p v-else-if="canShowNoSlotsMessage">
                    {{ t('forms.render.templates.dateTimeSelect.noSlotsAvailable') }}
                  </p>
                  <p v-else-if="!selectedDate && needsDurationSelection">
                    {{ t('forms.render.templates.dateTimeSelect.selectDateAndDuration') }}
                  </p>
                  <p v-else-if="needsDurationSelection && !selectedDuration">
                    {{ t('forms.render.templates.dateTimeSelect.selectDuration') }}
                  </p>
                  <p v-else>
                    {{ t('forms.render.templates.dateTimeSelect.selectDate') }}
                  </p>
                </div>
              </div>
              <p v-if="timeSlotErrors.length > 0" class="text-destructive mt-2 text-sm">
                {{ timeSlotErrors[0] }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>
