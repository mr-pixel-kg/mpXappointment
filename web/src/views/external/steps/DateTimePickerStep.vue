<template>
  <div class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">
        {{ step.title || "Select Date & Time" }}
      </h2>
      <p class="text-muted-foreground">
        {{ step.description || "Choose your preferred appointment time" }}
      </p>
    </header>

    <form>
      <div class="space-y-6">
        <div v-if="durationOptions.length > 0">
          <FormField v-slot="{ componentField }" name="duration">
            <FormItem>
              <FormLabel class="text-base font-medium">Duration</FormLabel>
              <FormControl>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Button
                    v-for="option in durationOptions"
                    :key="option.value"
                    :variant="
                      componentField.modelValue === option.value
                        ? 'default'
                        : 'outline'
                    "
                    type="button"
                    class="justify-center"
                    @click="
                      () => {
                        componentField['onUpdate:modelValue']?.(option.value);
                      }
                    "
                  >
                    {{ option.label }}
                  </Button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="grid lg:grid-cols-2 gap-3">
          <div>
            <FormField v-slot="{ componentField }" name="date">
              <FormItem>
                <FormLabel class="text-base font-medium">Select Date</FormLabel>
                <FormControl>
                  <div class="border h-[354px] rounded-lg">
                    <Calendar
                      :model-value="
                        calendarDateFromValue(componentField.modelValue)
                      "
                      class="w-full h-full"
                      :is-date-disabled="isDateDisabled"
                      @update:model-value="
                        (date) => {
                          const updateField =
                            componentField['onUpdate:modelValue'];
                          if (updateField) handleDateChange(date, updateField);
                        }
                      "
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>

          <div>
            <FormField v-slot="{ componentField }" name="timeSlot">
              <FormItem>
                <FormLabel class="text-base font-medium">
                  Available Time Slots
                  <span
                    v-if="values.date"
                    class="text-sm text-muted-foreground ml-2"
                  >
                    {{ formatDateValue(values.date) }}
                  </span>
                </FormLabel>
                <FormControl>
                  <div class="relative flex h-[354px] border rounded-lg p-4">
                    <div
                      v-if="bookingStore.isLoading"
                      class="flex items-center justify-center h-full"
                    >
                      <div
                        class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"
                      ></div>
                    </div>

                    <div
                      v-else-if="bookingStore.availableSlots.length > 0"
                      class="space-y-2 w-full overflow-y-auto"
                    >
                      <Button
                        v-for="slot in bookingStore.availableSlots"
                        :key="slot.start"
                        :variant="
                          componentField.modelValue?.start === slot.start
                            ? 'default'
                            : 'outline'
                        "
                        type="button"
                        class="w-full justify-start"
                        @click="
                          () => {
                            if (componentField['onUpdate:modelValue']) {
                              componentField['onUpdate:modelValue'](slot);
                            }
                            bookingStore.setTimeSlot(slot);
                          }
                        "
                      >
                        {{ formatTime(slot.start) }} -
                        {{ formatTime(slot.end) }}
                      </Button>
                    </div>

                    <div
                      v-else
                      class="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground text-center px-4"
                    >
                      <Clock class="h-12 w-12 mb-3 opacity-50" />
                      <p v-if="values.date && values.duration">
                        No time slots available for the selected date
                      </p>
                      <p v-else>
                        Select a date and duration to view available time slots
                      </p>
                    </div>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>
<script setup lang="ts">
import { computed, watch } from "vue";
import { useRoute } from "vue-router";
import { Clock } from "lucide-vue-next";
import {
  today,
  CalendarDate,
  getLocalTimeZone,
  type DateValue,
} from "@internationalized/date";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";
import { useForm } from "vee-validate";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useBookingStore } from "@/stores/booking.store";
import type { FormStep } from "@/services/calendar.service";
import type { TimeSlot } from "@/services/external.service";

interface Props {
  step: FormStep;
  stepIndex: number;
}

const props = defineProps<Props>();

const route = useRoute();
const bookingStore = useBookingStore();

const calendarSlug = computed(() => route.params.calendarSlug as string);

const durationOptions = computed<{ label: string; value: number }[]>(() => {
  return (
    props.step.fields?.find((f) => f.name === "duration")?.settings?.options ||
    []
  );
});

const validationSchema = toTypedSchema(
  z.object({
    duration:
      durationOptions.value.length > 0
        ? z.number().min(1, "Please select a duration")
        : z.number().optional(),
    date: z
      .object({
        year: z.number(),
        month: z.number(),
        day: z.number(),
      })
      .nullable()
      .refine((val) => val !== null, "Please select a date"),
    timeSlot: z
      .object({
        start: z.string(),
        end: z.string(),
      })
      .nullable()
      .refine((val) => val !== null, "Please select a time slot"),
  }),
);

const getInitialValues = () => {
  const stepData = bookingStore.formData.stepData[props.stepIndex] || {};
  return {
    duration:
      stepData.duration ??
      (durationOptions.value.length > 0
        ? durationOptions.value[0]?.value
        : undefined),
    date: stepData.date ?? null,
    timeSlot: bookingStore.formData.timeSlot ?? null,
  };
};

const { values, meta, setValues, resetForm } = useForm({
  validationSchema,
  initialValues: getInitialValues(),
});

watch(
  values,
  (newValues) => {
    bookingStore.updateStepData(props.stepIndex, newValues);
    if (
      newValues.timeSlot &&
      typeof newValues.timeSlot.start === "string" &&
      typeof newValues.timeSlot.end === "string"
    ) {
      bookingStore.setTimeSlot(newValues.timeSlot as TimeSlot);
    } else if (!newValues.timeSlot) {
      bookingStore.setTimeSlot(null);
    }
  },
  { deep: true },
);

watch(
  () => meta.value.valid,
  (isValid) => {
    bookingStore.updateStepValidation(props.stepIndex, isValid);
  },
  { immediate: true },
);

watch(
  () => ({
    stepData: bookingStore.formData.stepData[props.stepIndex],
    timeSlot: bookingStore.formData.timeSlot,
  }),
  (newStoreData) => {
    if (newStoreData.stepData || newStoreData.timeSlot) {
      const formValues = {
        duration:
          newStoreData.stepData?.duration ??
          (durationOptions.value.length > 0
            ? durationOptions.value[0]?.value
            : undefined),
        date: newStoreData.stepData?.date ?? null,
        timeSlot: newStoreData.timeSlot ?? null,
      };
      setValues(formValues);
    } else {
      resetForm({
        values: getInitialValues(),
      });
    }
  },
  { deep: true },
);

watch(
  () => ({ date: values.date, duration: values.duration }),
  async ({ date, duration }) => {
    if (
      date &&
      date.year &&
      date.month &&
      date.day &&
      typeof duration === "number" &&
      calendarSlug.value
    ) {
      const from = new Date(date.year, date.month - 1, date.day).toISOString();
      const to = new Date(
        date.year,
        date.month - 1,
        date.day,
        23,
        59,
        59,
        999,
      ).toISOString();

      try {
        await bookingStore.fetchAvailableSlots(calendarSlug.value, {
          from,
          to,
          slotSize: duration,
        });
      } catch (error) {
        console.error("Failed to fetch available slots:", error);
      }
    }
  },
  { deep: true },
);

const handleDateChange = (
  date: DateValue | undefined,
  updateField: (value: any) => void,
) => {
  if (!date) return;

  const calendarDate = date as CalendarDate;
  const dateValue = {
    year: calendarDate.year,
    month: calendarDate.month,
    day: calendarDate.day,
  };
  updateField(dateValue);
  bookingStore.setTimeSlot(null);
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
</script>
