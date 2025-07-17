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
          v-for="d in durations"
          :key="d"
          :variant="selectedDuration === d ? 'default' : 'outline'"
          class="flex-1"
          @click="selectedDuration = d"
        >
          {{ d }} min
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
import { ref, computed, watch, Ref } from "vue";
import { useRoute } from "vue-router";
import { Clock } from "lucide-vue-next";
import {
  today,
  getLocalTimeZone,
  type DateValue,
} from "@internationalized/date";

import { useExternalStore } from "@/stores/external.store.js";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";

const props = defineProps({
  formData: Object,
  stepIndex: { type: Number, required: true },
});
defineEmits(["update:formData"]);

const store = useExternalStore();
const calendarSlug = useRoute().params.calendarSlug as string;

const durations = [15, 30, 45, 60, 90, 120];

const selectedDuration = ref<number | null>(null);
const selectedDate = ref(today(getLocalTimeZone())) as Ref<DateValue>;
const selectedSlot = ref<{ start: string; end: string } | null>(null);

const slots = computed(() => store.slots || []);
const isLoading = computed(() => store.isLoading);

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });

const isSelected = (slot: { start: string; end: string }) =>
  selectedSlot.value?.start === slot.start;

const toggleSlot = (slot: { start: string; end: string }) => {
  selectedSlot.value = isSelected(slot) ? null : slot;
};
const isDateDisabled = (date: DateValue) => {
  const now = today(getLocalTimeZone());
  return date.compare(now) < 0;
};
watch(
  [selectedDate, selectedDuration],
  ([date, duration]) => {
    if (!date || !duration || !calendarSlug) {
      store.slots = [];
      selectedSlot.value = null;
      return;
    }

    const from = new Date(
      date.year,
      date.month - 1,
      date.day,
      0,
      0,
      0,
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

    store.fetchAvailableSlots(calendarSlug, { from, to, slotSize: duration });
    selectedSlot.value = null;
  },
  { immediate: true },
);

const isStepValid = computed(
  () =>
    !!selectedDuration.value && !!selectedDate.value && !!selectedSlot.value,
);

watch(
  isStepValid,
  (valid) => {
    store.updateStepValidation(props.stepIndex, valid, {
      ...(selectedDuration.value ? {} : { duration: "Duration is required" }),
      ...(selectedDate.value ? {} : { date: "Date is required" }),
      ...(selectedSlot.value ? {} : { time: "Time slot is required" }),
    });
  },
  { immediate: true },
);
</script>
