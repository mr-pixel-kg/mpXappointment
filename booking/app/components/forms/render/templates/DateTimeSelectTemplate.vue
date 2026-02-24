<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Clock } from 'lucide-vue-next';
import { getLocalTimeZone, parseDate, today } from '@internationalized/date';
import type { DateValue } from 'reka-ui';
import { Calendar } from '~/components/ui/calendar';
import { Button } from '~/components/ui/button';
import {
  TemplateFieldId,
  type AvailabilitySlotDto,
  type FieldOption,
  type FormStep,
} from '~/types';

const DEFAULT_DURATION_OPTIONS: FieldOption[] = [
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '45', label: '45 min' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1.5 hours' },
  { value: '120', label: '2 hours' },
];

const props = defineProps<{
  step: FormStep;
  modelValue: {
    date: string;
    time: string;
    start_time: string;
    end_time: string;
    duration: number | null;
  };
  errors?: Record<string, string>;
  disabled?: boolean;
  previewMode?: boolean;
  calendarFormId?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [
    value: {
      date: string;
      time: string;
      start_time: string;
      end_time: string;
      duration: number | null;
    },
  ];
}>();

const { t, locale } = useI18n();
const { formatTime, formatDateShort, utcToLocalDateString } = useFormatters();

const selectedCalendarDate = ref('');

const dateField = computed(() => props.step.fields?.find((f) => f.id === TemplateFieldId.DATE));
const timeField = computed(() => props.step.fields?.find((f) => f.id === TemplateFieldId.TIME));
const durationField = computed(() =>
  props.step.fields?.find((f) => f.id === TemplateFieldId.DURATION),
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

const durationOptions = computed<FieldOption[]>(
  () => durationField.value?.options ?? DEFAULT_DURATION_OPTIONS,
);

const defaultDuration = computed(() => {
  const defaultVal = durationField.value?.defaultValue;
  if (typeof defaultVal === 'string') return Number(defaultVal);
  if (typeof defaultVal === 'number') return defaultVal;
  return undefined;
});

const selectedDuration = computed(
  () => props.modelValue?.duration ?? defaultDuration.value ?? null,
);
const selectedDate = computed(() => {
  if (props.modelValue?.start_time) {
    return utcToLocalDateString(props.modelValue.start_time);
  }
  return selectedCalendarDate.value;
});

const needsDurationSelection = computed(() => durationOptions.value.length > 1);

const calendarFormIdRef = computed(() => props.calendarFormId);
const previewModeRef = computed(() => !!props.previewMode);
const selectedDurationRef = computed(() => selectedDuration.value);

const { isLoadingSlots, fetchError, availableSlots, fetchAvailability, generatePreviewSlots } =
  useAvailability({
    calendarFormId: calendarFormIdRef,
    previewMode: previewModeRef,
    selectedDuration: selectedDurationRef,
    selectedCalendarDate,
  });

const slotsForSelectedDate = computed(() => {
  if (!selectedDate.value) return [];
  return availableSlots.value.filter(
    (slot) => utcToLocalDateString(slot.start) === selectedDate.value,
  );
});

const datesWithSlots = computed(() => {
  const dates = new Set<string>();
  availableSlots.value.forEach((slot) => dates.add(utcToLocalDateString(slot.start)));
  return dates;
});

const canShowNoSlotsMessage = computed(() => {
  return selectedDate.value && (!needsDurationSelection.value || selectedDuration.value);
});

const selectedTimeSlot = computed(() => {
  if (!props.modelValue?.start_time) return undefined;
  return availableSlots.value.find((slot) => {
    return slot.start === props.modelValue.start_time;
  });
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

function calendarDateFromValue(dateStr: string): DateValue | undefined {
  if (!dateStr) return undefined;
  try {
    return parseDate(dateStr);
  } catch {
    return undefined;
  }
}

function isDateDisabled(date: DateValue): boolean {
  if (props.previewMode) return false;
  const todayDate = today(getLocalTimeZone());
  if (date.compare(todayDate) < 0) return true;
  const dateStr = `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
  return !datesWithSlots.value.has(dateStr);
}

function handleDateChange(newDate: DateValue | undefined) {
  if (!newDate) {
    selectedCalendarDate.value = '';
    if (props.previewMode) {
      availableSlots.value = [];
    }
    emit('update:modelValue', {
      ...props.modelValue,
      date: '',
      time: '',
      start_time: '',
      end_time: '',
    });
    return;
  }

  const dateStr = `${newDate.year}-${String(newDate.month).padStart(2, '0')}-${String(newDate.day).padStart(2, '0')}`;

  if (dateStr === selectedCalendarDate.value || dateStr === selectedDate.value) {
    selectedCalendarDate.value = '';
    if (props.previewMode) {
      availableSlots.value = [];
    }
    emit('update:modelValue', {
      ...props.modelValue,
      date: '',
      time: '',
      start_time: '',
      end_time: '',
    });
    return;
  }

  selectedCalendarDate.value = dateStr;
  emit('update:modelValue', {
    ...props.modelValue,
    date: dateStr,
    time: '',
    start_time: '',
    end_time: '',
  });

  if (props.previewMode && selectedDuration.value) {
    availableSlots.value = generatePreviewSlots(dateStr, selectedDuration.value);
  }
}

function updateDuration(value: string) {
  const numValue = Number(value);

  if (selectedDuration.value === numValue) {
    selectedCalendarDate.value = '';
    if (props.previewMode) {
      availableSlots.value = [];
    }
    emit('update:modelValue', {
      ...props.modelValue,
      duration: null,
      date: '',
      time: '',
      start_time: '',
      end_time: '',
    });
    return;
  }

  selectedCalendarDate.value = '';
  emit('update:modelValue', {
    ...props.modelValue,
    duration: numValue,
    date: '',
    time: '',
    start_time: '',
    end_time: '',
  });
}

function selectTimeSlot(slot: AvailabilitySlotDto) {
  const dateStr = utcToLocalDateString(slot.start);
  const timeStr = formatTime(slot.start);
  emit('update:modelValue', {
    ...props.modelValue,
    date: dateStr,
    time: timeStr,
    start_time: slot.start,
    end_time: slot.end,
  });
}

onMounted(() => {
  if (props.modelValue?.duration === null && defaultDuration.value !== undefined) {
    emit('update:modelValue', {
      ...props.modelValue,
      duration: defaultDuration.value,
    });
  }

  if (!props.previewMode && props.calendarFormId) {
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
              :disabled="disabled"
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
                :class="{ 'border-destructive': dateErrors.length > 0 }"
              >
                <Calendar
                  :default-placeholder="today(getLocalTimeZone())"
                  :model-value="calendarDateFromValue(selectedDate || '')"
                  :locale="locale"
                  :week-starts-on="1"
                  class="w-full"
                  :disabled="disabled"
                  :is-date-disabled="isDateDisabled"
                  :min-value="today(getLocalTimeZone())"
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
                  <p>{{ fetchError }}</p>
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
                    :disabled="disabled"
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
