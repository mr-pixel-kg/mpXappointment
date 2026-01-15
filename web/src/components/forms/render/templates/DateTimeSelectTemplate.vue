<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Clock } from 'lucide-vue-next';
import { getLocalTimeZone, today, parseDate } from '@internationalized/date';
import type { DateValue } from 'reka-ui';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import type { FormStep, FieldOption, AvailabilitySlotDto } from '@/types';
import { publicBookingApi } from '@/api/public-booking.api';
import { DEFAULT_DURATION_OPTIONS } from '@/lib/form-templates';

const props = defineProps<{
  step: FormStep;
  modelValue: {
    start_time: string;
    end_time: string;
    duration: number;
  };
  errors?: Record<string, string>;
  disabled?: boolean;
  previewMode?: boolean;
  calendarFormId?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: { start_time: string; end_time: string; duration: number }];
}>();

const { t } = useI18n();

// State
const isLoadingSlots = ref(false);
const fetchError = ref<string | null>(null);
const availableSlots = ref<AvailabilitySlotDto[]>([]);
const selectedCalendarDate = ref<string>(''); // Local state for calendar date selection (YYYY-MM-DD)

// Field config from step
const startTimeField = computed(() => props.step.fields?.find((f) => f.id === 'start_time'));
const endTimeField = computed(() => props.step.fields?.find((f) => f.id === 'end_time'));
const durationField = computed(() => props.step.fields?.find((f) => f.id === 'duration'));

const dateLabel = computed(
  () => startTimeField.value?.label ?? t('forms.render.templates.dateTimeSelect.dateLabel'),
);
const timeSlotsLabel = computed(
  () => endTimeField.value?.label ?? t('forms.render.templates.dateTimeSelect.timeLabel'),
);

const durationOptions = computed<FieldOption[]>(
  () => durationField.value?.options ?? DEFAULT_DURATION_OPTIONS,
);

const defaultDuration = computed(() => {
  const defaultVal = durationField.value?.defaultValue;
  if (typeof defaultVal === 'string') return Number(defaultVal);
  if (typeof defaultVal === 'number') return defaultVal;
  return 30;
});

// Selected values
const selectedDuration = computed(() => props.modelValue?.duration ?? defaultDuration.value);
const selectedDate = computed(() => {
  // If we have a selected time slot, derive date from start_time
  if (props.modelValue?.start_time) {
    return props.modelValue.start_time.split('T')[0];
  }
  // Otherwise use the local calendar date selection
  return selectedCalendarDate.value;
});

const needsDurationSelection = computed(() => durationOptions.value.length > 1);

// Derived data
const slotsForSelectedDate = computed(() => {
  if (!selectedDate.value) return [];
  return availableSlots.value.filter((slot) => slot.date === selectedDate.value);
});

const datesWithSlots = computed(() => {
  const dates = new Set<string>();
  availableSlots.value.forEach((slot) => dates.add(slot.date));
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

// Errors
const durationErrors = computed(() => (props.errors?.duration ? [props.errors.duration] : []));
const dateErrors = computed(() => (props.errors?.start_time ? [props.errors.start_time] : []));
const timeSlotErrors = computed(() => (props.errors?.end_time ? [props.errors.end_time] : []));

// Helpers
function calendarDateFromValue(dateStr: string): DateValue | undefined {
  if (!dateStr) return undefined;
  try {
    return parseDate(dateStr);
  } catch {
    return undefined;
  }
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatDateValue(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('de-DE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  } catch {
    return dateStr;
  }
}

function isDateDisabled(date: DateValue): boolean {
  if (props.previewMode) return false;
  const todayDate = today(getLocalTimeZone());
  if (date.compare(todayDate) < 0) return true;
  const dateStr = `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
  return !datesWithSlots.value.has(dateStr);
}

// Event handlers
function handleDateChange(newDate: DateValue | undefined) {
  if (!newDate) return;
  const dateStr = `${newDate.year}-${String(newDate.month).padStart(2, '0')}-${String(newDate.day).padStart(2, '0')}`;
  // Update local calendar date selection
  selectedCalendarDate.value = dateStr;
  // Clear start_time and end_time when date changes (user needs to select a time slot)
  emit('update:modelValue', { ...props.modelValue, start_time: '', end_time: '' });
}

function updateDuration(value: string) {
  // Clear selection when duration changes (slots will reload)
  selectedCalendarDate.value = '';
  emit('update:modelValue', {
    ...props.modelValue,
    duration: Number(value),
    start_time: '',
    end_time: '',
  });
}

function selectTimeSlot(slot: AvailabilitySlotDto) {
  // Emit the ISO datetime strings directly from the slot
  emit('update:modelValue', { ...props.modelValue, start_time: slot.start, end_time: slot.end });
}

// API
async function fetchAvailability() {
  if (!props.calendarFormId || props.previewMode) return;

  isLoadingSlots.value = true;
  fetchError.value = null;

  try {
    const todayDate = today(getLocalTimeZone());
    const startDate = `${todayDate.year}-${String(todayDate.month).padStart(2, '0')}-${String(todayDate.day).padStart(2, '0')}`;
    const endDateObj = todayDate.add({ days: 30 });
    const endDate = `${endDateObj.year}-${String(endDateObj.month).padStart(2, '0')}-${String(endDateObj.day).padStart(2, '0')}`;

    const response = await publicBookingApi.getAvailability(props.calendarFormId, {
      startDate,
      endDate,
      slotDuration: selectedDuration.value,
    });

    availableSlots.value = response.availableSlots;
  } catch (e) {
    fetchError.value = t('forms.render.templates.dateTimeSelect.fetchError');
    console.error('Failed to fetch availability:', e);
  } finally {
    isLoadingSlots.value = false;
  }
}

// Watchers
watch(
  () => selectedDuration.value,
  () => {
    if (!props.previewMode) {
      availableSlots.value = [];
      fetchAvailability();
    }
  },
);

// Lifecycle
onMounted(() => {
  if (!props.previewMode && props.calendarFormId) {
    if (!props.modelValue?.duration) {
      emit('update:modelValue', {
        ...props.modelValue,
        duration: defaultDuration.value,
      });
    }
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
        <!-- Duration Selection -->
        <div v-if="durationOptions.length > 1">
          <div>
            <label class="text-base font-medium">
              {{ t('forms.render.templates.dateTimeSelect.durationLabel') }}
            </label>
            <div class="mt-2 flex w-full flex-row gap-2 overflow-x-auto">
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
            <div v-if="durationErrors.length > 0" class="text-destructive mt-1 text-sm font-medium">
              {{ durationErrors[0] }}
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-3 md:flex-row md:items-start">
          <!-- Date Selection -->
          <div class="flex flex-1">
            <div class="flex w-full flex-col">
              <label class="text-base font-medium">{{ dateLabel }}</label>
              <div class="mt-2 rounded-lg border">
                <Calendar
                  :default-placeholder="today(getLocalTimeZone())"
                  :model-value="calendarDateFromValue(selectedDate || '')"
                  locale="de"
                  class="w-full"
                  :disabled="disabled"
                  :is-date-disabled="isDateDisabled"
                  :min-value="today(getLocalTimeZone())"
                  layout="month-and-year"
                  @update:model-value="handleDateChange"
                />
              </div>
              <div v-if="dateErrors.length > 0" class="text-destructive mt-1 text-sm font-medium">
                {{ dateErrors[0] }}
              </div>
            </div>
          </div>

          <!-- Time Slot Selection -->
          <div class="flex min-h-80 flex-1 md:min-h-0 md:self-stretch">
            <div class="flex w-full flex-col">
              <label class="text-base font-medium">
                {{ timeSlotsLabel }}
                <span v-if="selectedDate" class="text-muted-foreground ml-2 text-sm">
                  {{ formatDateValue(selectedDate) }}
                </span>
              </label>
              <div
                class="relative mt-2 flex min-h-0 flex-1 flex-col rounded-lg border p-4"
                :class="{ 'border-destructive': timeSlotErrors.length > 0 }"
              >
                <!-- Loading State -->
                <div v-if="isLoadingSlots" class="flex h-full items-center justify-center">
                  <div class="border-primary h-8 w-8 animate-spin rounded-full border-b-2"></div>
                </div>

                <!-- Error State -->
                <div
                  v-else-if="fetchError"
                  class="text-destructive absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
                >
                  <p>{{ fetchError }}</p>
                  <Button variant="outline" size="sm" class="mt-2" @click="fetchAvailability">
                    {{ t('forms.render.templates.dateTimeSelect.retry') }}
                  </Button>
                </div>

                <!-- Available Slots -->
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

                <!-- No Slots Available -->
                <div
                  v-else
                  class="text-muted-foreground absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
                >
                  <Clock class="mb-3 h-12 w-12 opacity-50" />
                  <p v-if="previewMode">
                    {{ t('forms.render.templates.dateTimeSelect.previewNote') }}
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
              <div
                v-if="timeSlotErrors.length > 0"
                class="text-destructive mt-1 text-sm font-medium"
              >
                {{ timeSlotErrors[0] }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>
