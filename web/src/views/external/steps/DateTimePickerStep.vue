<template>
  <div class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">Select Your Appointment</h2>
      <p class="text-muted-foreground">Choose duration, date, and time slots</p>
    </header>

    <div class="space-y-3">
      <Label class="text-base font-medium">Duration</Label>
      <div class="flex gap-2">
        <Button
          v-for="d in durationOptions"
          :key="d.value"
          :variant="selectedDuration === d.value ? 'default' : 'outline'"
          class="flex-1"
          @click="selectedDuration = d.value"
        >
          {{ d.label }}
        </Button>
      </div>
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <div class="space-y-3">
        <Label class="text-base font-medium">Select Date</Label>
        <div class="border rounded-lg p-4">
          <Calendar
            v-model="selectedDate"
            class="w-full"
            :is-date-disabled="isDateDisabled"
          />
        </div>
      </div>

      <div class="space-y-3">
        <Label class="text-base font-medium">
          Available Time Slots
          <span v-if="selectedDate" class="text-sm text-muted-foreground ml-2">
            {{ selectedDate }}
          </span>
        </Label>

        <div class="relative">
          <div v-if="isLoading" class="flex items-center justify-center py-12">
            <div
              class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"
            ></div>
          </div>

          <div
            v-else-if="slots.length"
            class="space-y-2 max-h-80 overflow-y-auto"
          >
            <Button
              v-for="slot in slots"
              :key="slot.start"
              :variant="isSelected(slot) ? 'default' : 'outline'"
              class="w-full justify-start"
              @click="toggleSlot(slot)"
            >
              {{ formatTime(slot.start) }} - {{ formatTime(slot.end) }}
            </Button>
          </div>

          <div v-else class="text-center py-12 text-muted-foreground">
            <Clock class="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p v-if="selectedDate && selectedDuration">No slots available</p>
            <p v-else>
              Select a date and duration to view available time slots
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, Ref, watch } from "vue";
import { useRoute } from "vue-router";
import { Clock } from "lucide-vue-next";
import {
  today,
  CalendarDate,
  getLocalTimeZone,
  DateValue,
} from "@internationalized/date";

import { Label } from "@/components/ui/label";
import { useExternalStore } from "@/stores/external.store.ts";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";

const props = defineProps<{
  formData: any;
  step: any;
  stepIndex: number;
}>();

defineEmits(["update:formData"]);

const store = useExternalStore();
const calendarSlug = useRoute().params.calendarSlug as string;

const stepData = computed(
  () => store.formData.stepData?.[props.stepIndex] || {},
);

const selectedDuration = ref<number | null>(stepData.value.duration ?? null);
const selectedDate = ref<CalendarDate>(
  stepData.value.date
    ? new CalendarDate(
        stepData.value.date.year,
        stepData.value.date.month,
        stepData.value.date.day,
      )
    : today(getLocalTimeZone()),
) as Ref<CalendarDate>;
const selectedSlot = ref<{ start: string; end: string } | null>(
  stepData.value.time ?? null,
);

const durationOptions = computed(
  () =>
    props.step.fields?.find((f: any) => f.name === "duration")?.settings
      ?.options ?? [],
);
const slots = computed(() => store.slots);
const isLoading = computed(() => store.isLoading);

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });

const isSelected = (slot: { start: string; end: string }) =>
  selectedSlot.value?.start === slot.start;

const toggleSlot = (slot: { start: string; end: string }) =>
  (selectedSlot.value = isSelected(slot) ? null : slot);

const isDateDisabled = (date: DateValue) =>
  date.compare(today(getLocalTimeZone())) < 0;

watch(
  [selectedDuration, selectedDate, selectedSlot],
  ([duration, date, time]) => {
    const valid = !!(duration && date && time);
    store.updateStepValidation(props.stepIndex, valid, {
      ...(duration ? {} : { duration: "Duration is required" }),
      ...(date ? {} : { date: "Date is required" }),
      ...(time ? {} : { time: "Time slot is required" }),
    });

    if (valid) {
      store.formData.start = time!.start;
      store.formData.end = time!.end;
      store.updateStepData(props.stepIndex, { duration, date, time });
    }
  },
  { immediate: true },
);

watch(
  [selectedDate, selectedDuration],
  ([date, duration]) => {
    if (!date || !duration || !calendarSlug) {
      store.slots = [];
      selectedSlot.value = null;
      return;
    }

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
    store.fetchAvailableSlots(calendarSlug, { from, to, slotSize: duration });
    selectedSlot.value = null;
  },
  { immediate: true },
);

watch(
  () => stepData.value,
  (newData) => {
    if (newData.duration !== selectedDuration.value) {
      selectedDuration.value = newData.duration ?? null;
    }

    if (
      newData.date &&
      (newData.date.year !== selectedDate.value.year ||
        newData.date.month !== selectedDate.value.month ||
        newData.date.day !== selectedDate.value.day)
    ) {
      selectedDate.value = new CalendarDate(
        newData.date.year,
        newData.date.month,
        newData.date.day,
      );
    }

    if (
      !newData.time ||
      newData.time.start !== selectedSlot.value?.start ||
      newData.time.end !== selectedSlot.value?.end
    ) {
      selectedSlot.value = newData.time ?? null;
    }
  },
  { deep: false, immediate: true },
);
</script>
