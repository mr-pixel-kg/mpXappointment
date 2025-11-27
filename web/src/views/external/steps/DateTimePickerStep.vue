<template>
  <div class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">
        {{ step.config?.title }}
      </h2>
      <p class="text-muted-foreground">
        {{ step.config?.description }}
      </p>
    </header>

    <form @submit.prevent>
      <div class="space-y-6">
        <!-- Duration Selection -->
        <div v-if="durationOptions.length > 1">
          <div>
            <label class="text-base font-medium">{{
              step.config?.durationLabel
            }}</label>
            <div class="flex overflow-x-scroll flex-row gap-2 w-full mt-2">
              <Button
                v-for="option in durationOptions"
                :key="option.value"
                :variant="
                  selectedDuration === option.value ? 'default' : 'outline'
                "
                type="button"
                class="justify-center flex-1"
                @click="updateDuration(option.value)"
              >
                {{ option.label }}
              </Button>
            </div>
            <div
              v-if="durationErrors.length > 0"
              class="text-sm font-medium text-destructive mt-1"
            >
              {{ durationErrors[0] }}
            </div>
          </div>
        </div>

        <div class="flex md:flex-row flex-col gap-3 md:items-start">
          <!-- Date Selection -->
          <div class="flex flex-1">
            <div class="flex flex-col w-full">
              <label class="text-base font-medium">{{
                step.config?.dateLabel
              }}</label>
              <div class="border rounded-lg mt-2">
                <Calendar
                  :model-value="calendarDateFromValue(selectedDate)"
                  locale="de"
                  class="w-full"
                  :is-date-disabled="isDateDisabled"
                  @update:model-value="handleDateChange"
                />
              </div>
              <div
                v-if="dateErrors.length > 0"
                class="text-sm font-medium text-destructive mt-1"
              >
                {{ dateErrors[0] }}
              </div>
            </div>
          </div>

          <!-- Time Slot Selection -->
          <div class="flex min-h-80 md:min-h-0 flex-1 md:self-stretch">
            <div class="w-full flex flex-col">
              <label class="text-base font-medium">
                {{ step.config?.timeSlotsLabel }}
                <span
                  v-if="selectedDate"
                  class="text-sm text-muted-foreground ml-2"
                >
                  {{ formatDateValue(selectedDate) }}
                </span>
              </label>
              <div
                class="relative flex-1 flex flex-col border rounded-lg p-4 mt-2 min-h-0"
              >
                <!-- Loading State -->
                <div
                  v-if="isLoadingSlots"
                  class="flex items-center justify-center h-full"
                >
                  <div
                    class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"
                  ></div>
                </div>

                <!-- Available Slots -->
                <div
                  v-else-if="availableSlots.length > 0"
                  class="space-y-2 overflow-y-auto absolute inset-4"
                >
                  <Button
                    v-for="slot in availableSlots"
                    :key="slot.start"
                    :variant="
                      stepData.timeSlot?.start === slot.start
                        ? 'default'
                        : 'outline'
                    "
                    type="button"
                    class="w-full justify-start"
                    @click="selectTimeSlot(slot)"
                  >
                    {{ formatTime(slot.start) }} -
                    {{ formatTime(slot.end) }}
                  </Button>
                </div>

                <!-- No Slots Available -->
                <div
                  v-else
                  class="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground text-center px-4"
                >
                  <Clock class="h-12 w-12 mb-3 opacity-50" />
                  <p v-if="canShowNoSlotsMessage">
                    {{ t("external.steps.dateTime.noSlotsAvailable") }}
                  </p>
                  <p v-else-if="!selectedDate && needsDurationSelection">
                    {{ t("external.steps.dateTime.selectDateAndDuration") }}
                  </p>
                  <p v-else-if="needsDurationSelection">
                    {{ t("external.steps.dateTime.selectDuration") }}
                  </p>
                  <p v-else>{{ t("external.steps.dateTime.selectDate") }}</p>
                </div>
              </div>
              <div
                v-if="timeSlotErrors.length > 0"
                class="text-sm font-medium text-destructive mt-1"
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

<script setup lang="ts">
import { computed, watch, ref, onMounted } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { Clock } from "lucide-vue-next";

const { t } = useI18n();
import {
  today,
  CalendarDate,
  getLocalTimeZone,
  type DateValue,
} from "@internationalized/date";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useBookingStore } from "@/stores/booking.store";
import type { FormStep } from "@/services/forms.service";
import type { TimeSlot } from "@/services/external.service";
import ExternalService from "@/services/external.service";
import { isValidDate } from "@/utils/validation";

interface Props {
  step: FormStep;
  stepIndex: number;
}

const props = defineProps<Props>();

const route = useRoute();
const bookingStore = useBookingStore();

const organizationSlug = computed(() => route.params.orgSlug as string);
const calendarSlug = computed(() => route.params.calendarSlug as string);
const stepData = computed(() => bookingStore.formData[props.stepIndex] || {});
// Duration configuration
const durationOptions = computed<{ label: string; value: number }[]>(() => {
  // Check if step config has duration options (try multiple possible config names)
  if (props.step.config?.durations) {
    return props.step.config.durations;
  }
  return [];
});

// Computed values from store
const selectedDuration = computed(() => {
  if (durationOptions.value.length === 1) {
    return durationOptions.value[0].value;
  }
  return stepData.value.duration || null;
});

const selectedDate = computed(() => {
  return stepData.value.date || null;
});

// Local validation state (components handle their own validation now)
const durationErrors = ref<string[]>([]);
const dateErrors = ref<string[]>([]);
const timeSlotErrors = ref<string[]>([]);

// Helper computed values
const needsDurationSelection = computed(() => {
  return durationOptions.value.length > 1 && !selectedDuration.value;
});

// Local state for slot management
const availableSlots = ref<TimeSlot[]>([]);
const isLoadingSlots = ref(false);

const canShowNoSlotsMessage = computed(() => {
  return (
    selectedDate.value &&
    (selectedDuration.value || durationOptions.value.length === 0) &&
    !isLoadingSlots.value
  );
});

// Methods
const updateDuration = (duration: number) => {
  bookingStore.updateField(props.stepIndex, "duration", duration);
};

const updateDate = (date: any) => {
  bookingStore.updateField(props.stepIndex, "date", date);
};

const selectTimeSlot = (slot: TimeSlot) => {
  // Store the time slot in form data only
  bookingStore.updateField(props.stepIndex, "timeSlot", slot);
};

const handleDateChange = (date: DateValue | undefined) => {
  if (!date) return;

  const calendarDate = date as CalendarDate;
  const dateValue = {
    year: calendarDate.year,
    month: calendarDate.month,
    day: calendarDate.day,
  };

  updateDate(dateValue);
};

const isDateDisabled = (date: DateValue): boolean => {
  return (date as CalendarDate).compare(today(getLocalTimeZone())) < 0;
};

const calendarDateFromValue = (val: any): CalendarDate | undefined => {
  return val?.year ? new CalendarDate(val.year, val.month, val.day) : undefined;
};

const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });

const formatDateValue = (date: any): string => {
  if (
    date &&
    typeof date.year === "number" &&
    typeof date.month === "number" &&
    typeof date.day === "number"
  ) {
    return new Date(date.year, date.month - 1, date.day).toLocaleDateString();
  }
  return "";
};

const getTimeOfDay = (isoString: string): string => {
  const date = new Date(isoString);
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
};

const fetchAvailableSlots = async (
  from: string,
  to: string,
  slotSize: number,
) => {
  if (!organizationSlug.value || !calendarSlug.value) return;

  isLoadingSlots.value = true;
  try {
    const slots = await ExternalService.getAvailableSlots(
      organizationSlug.value,
      calendarSlug.value,
      {
        from,
        to,
        slotSize,
      },
    );
    availableSlots.value = slots;
  } catch (error) {
    console.error("Failed to fetch available slots:", error);
    availableSlots.value = [];
  } finally {
    isLoadingSlots.value = false;
  }
};

// Watch for date and duration changes to fetch slots
watch(
  () => ({
    date: selectedDate.value,
    duration: selectedDuration.value,
  }),
  async ({ date, duration }) => {
    // Store the currently selected time slot before clearing
    const persistedTimeSlot = stepData.value.timeSlot;

    // Clear slots if no date/duration (happens on reset)
    if (!date || !date.year || !duration) {
      availableSlots.value = [];
    }

    if (date && date.year && date.month && date.day && calendarSlug.value) {
      let effectiveDuration = duration;

      // Use single duration option if only one available
      if (!effectiveDuration && durationOptions.value.length === 1) {
        effectiveDuration = durationOptions.value[0]?.value;
      }

      // Default duration if no options specified
      if (!effectiveDuration && durationOptions.value.length === 0) {
        effectiveDuration = 60;
      }

      if (effectiveDuration) {
        const from = new Date(
          date.year,
          date.month - 1,
          date.day,
        ).toISOString();
        const to = new Date(
          date.year,
          date.month - 1,
          date.day,
          23,
          59,
          59,
          999,
        ).toISOString();

        await fetchAvailableSlots(from, to, effectiveDuration);

        if (persistedTimeSlot && availableSlots.value.length > 0) {
          let matchingSlot = availableSlots.value.find(
            (slot) => slot.start === persistedTimeSlot.start,
          );

          if (!matchingSlot) {
            const persistedTime = getTimeOfDay(persistedTimeSlot.start);
            matchingSlot = availableSlots.value.find(
              (slot) => getTimeOfDay(slot.start) === persistedTime,
            );
          }

          if (matchingSlot) {
            bookingStore.updateField(props.stepIndex, "timeSlot", matchingSlot);
          } else {
            selectTimeSlot(availableSlots.value[0]);
          }
        } else if (availableSlots.value.length > 0) {
          selectTimeSlot(availableSlots.value[0]);
        }
      }
    } else {
      availableSlots.value = [];
      if (stepData.value.timeSlot) {
        bookingStore.updateField(props.stepIndex, "timeSlot", null);
      }
    }
  },
  { deep: true, immediate: true },
);

const findFirstAvailableDate = async () => {
  const todayDate = today(getLocalTimeZone());
  const endDate = todayDate.add({ days: 90 });

  const duration =
    durationOptions.value.length === 1
      ? durationOptions.value[0].value
      : durationOptions.value[0]?.value || 60;

  const from = new Date(
    todayDate.year,
    todayDate.month - 1,
    todayDate.day,
  ).toISOString();
  const to = new Date(
    endDate.year,
    endDate.month - 1,
    endDate.day,
    23,
    59,
    59,
  ).toISOString();

  try {
    const slots = await ExternalService.getAvailableSlots(
      organizationSlug.value,
      calendarSlug.value,
      { from, to, slotSize: duration },
    );

    if (slots.length > 0) {
      const firstSlotDate = new Date(slots[0].start);
      return {
        year: firstSlotDate.getFullYear(),
        month: firstSlotDate.getMonth() + 1,
        day: firstSlotDate.getDate(),
      };
    }
  } catch (error) {
    console.error("Failed to find first available date:", error);
  }

  return {
    year: todayDate.year,
    month: todayDate.month,
    day: todayDate.day,
  };
};

const setDefaults = async () => {
  if (durationOptions.value.length > 0 && !selectedDuration.value) {
    updateDuration(durationOptions.value[0].value);
  }

  if (!selectedDate.value) {
    isLoadingSlots.value = true;
    const dateValue = await findFirstAvailableDate();
    updateDate(dateValue);
    isLoadingSlots.value = false;
  }
};

watch(
  () => stepData.value,
  async (newStepData) => {
    if (!newStepData || Object.keys(newStepData).length === 0) {
      await setDefaults();
    }
  },
);

onMounted(async () => {
  await setDefaults();
});

// Validation computed properties
const isValidDateField = computed(() => isValidDate(selectedDate.value));
const isValidDurationField = computed(() => !!selectedDuration.value);
const isValidTimeSlotField = computed(() => !!stepData.value.timeSlot);

// Overall step validation
const isValid = computed(() => {
  return (
    isValidDateField.value &&
    isValidDurationField.value &&
    isValidTimeSlotField.value
  );
});

// Expose isValid to parent component
defineExpose({
  isValid,
});
</script>
