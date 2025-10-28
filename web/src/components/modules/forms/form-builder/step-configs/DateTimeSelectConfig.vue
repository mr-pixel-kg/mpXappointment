<script setup lang="ts">
import { Plus, Trash2, GripVertical } from "lucide-vue-next";
import draggable from "vuedraggable";
import { computed } from "vue";

import {
  StepTemplateType,
  FieldConditions,
  FormStep,
} from "@/services/forms.service";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import ConditionBuilder from "../conditions/ConditionBuilder.vue";
import { storeToRefs } from "pinia";
import { useFormBuilderStore } from "@/stores/form-builder.store";

interface Duration {
  label: string;
  value: number;
}

interface DateTimeSelectConfig {
  title?: string;
  description?: string;
  dateLabel?: string;
  durationLabel?: string;
  timeSlotsLabel?: string;
  minDate?: number;
  maxDate?: number;
  durations?: Duration[];
  dateConditions?: FieldConditions;
  durationConditions?: FieldConditions;
}

interface Props {
  step: FormStep;
  template: StepTemplateType;
  config: DateTimeSelectConfig;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update-config": [config: DateTimeSelectConfig];
}>();

const formBuilderStore = useFormBuilderStore();
const { form } = storeToRefs(formBuilderStore);

// Get all available steps for condition builder
const availableSteps = computed<FormStep[]>(() => {
  if (!form.value) return [];
  return form.value.steps;
});

// Use the actual step ID from the step prop
const currentStepId = computed(() => props.step.id);

function updateConfig(key: keyof DateTimeSelectConfig, value: any) {
  emit("update-config", { ...props.config, [key]: value });
}

function updateConfigString(key: string, value: string | number | boolean) {
  emit("update-config", { ...props.config, [key]: value });
}

function addDuration() {
  const currentDurations = props.config.durations || [];
  updateConfig("durations", [...currentDurations, { label: "", value: 30 }]);
}

function removeDuration(index: number) {
  const currentDurations = props.config.durations || [];
  updateConfig(
    "durations",
    currentDurations.filter((_: Duration, i: number) => i !== index),
  );
}

function updateDuration(index: number, field: "label" | "value", value: any) {
  const currentDurations = [...(props.config.durations || [])];
  currentDurations[index] = {
    ...currentDurations[index],
    [field]: field === "value" ? parseInt(value) : value,
  };
  updateConfig("durations", currentDurations);
}

function handleDurationsReorder(newDurations: Duration[]) {
  updateConfig("durations", newDurations);
}

function handleDateConditionsUpdate(conditions: FieldConditions) {
  updateConfig("dateConditions", conditions);
}

function handleDurationConditionsUpdate(conditions: FieldConditions) {
  updateConfig("durationConditions", conditions);
}
</script>

<template>
  <div class="space-y-4">
    <h3 class="text-base font-medium">Date & Time Settings</h3>

    <!-- Title and Description -->
    <div class="space-y-2">
      <Label for="step-title">Step Title</Label>
      <Input
        id="step-title"
        :model-value="config.title || 'Select Date & Time'"
        placeholder="Select Date & Time"
        @update:model-value="(value) => updateConfigString('title', value)"
      />
    </div>

    <div class="space-y-2">
      <Label for="step-description">Step Description</Label>
      <Textarea
        id="step-description"
        :model-value="
          config.description || 'Choose your preferred date and time'
        "
        placeholder="Choose your preferred date and time"
        rows="2"
        @update:model-value="
          (value) => updateConfigString('description', value)
        "
      />
    </div>

    <!-- Field Labels -->
    <div class="grid grid-cols-2 gap-4">
      <div class="space-y-2">
        <Label for="date-label">Date Field Label</Label>
        <Input
          id="date-label"
          :model-value="config.dateLabel || 'Date'"
          placeholder="Date"
          @update:model-value="
            (value) => updateConfigString('dateLabel', value)
          "
        />
      </div>

      <div class="space-y-2">
        <Label for="duration-label">Duration Field Label</Label>
        <Input
          id="duration-label"
          :model-value="config.durationLabel || 'Duration'"
          placeholder="Duration"
          @update:model-value="
            (value) => updateConfigString('durationLabel', value)
          "
        />
      </div>
      <div class="space-y-2">
        <Label for="duration-label">Time Slot Select Label</Label>
        <Input
          id="timeslot-label"
          :model-value="config.timeSlotsLabel || 'Time Slots'"
          placeholder="Time Slots"
          @update:model-value="
            (value) => updateConfigString('timeSlotsLabel', value)
          "
        />
      </div>
    </div>

    <!-- Date Range Settings -->
    <div class="grid grid-cols-2 gap-4">
      <div class="space-y-2">
        <Label for="min-date">Minimum Date (days from today)</Label>
        <Input
          id="min-date"
          type="number"
          min="0"
          :model-value="config.minDate ?? 0"
          placeholder="0"
          @update:model-value="
            (value: string | number) =>
              updateConfigString('minDate', parseInt(String(value)))
          "
        />
        <p class="text-xs text-muted-foreground">0 = today, 1 = tomorrow</p>
      </div>

      <div class="space-y-2">
        <Label for="max-date">Maximum Date (days from today)</Label>
        <Input
          id="max-date"
          type="number"
          min="1"
          :model-value="config.maxDate ?? 30"
          placeholder="30"
          @update:model-value="
            (value: string | number) =>
              updateConfigString('maxDate', parseInt(String(value)))
          "
        />
        <p class="text-xs text-muted-foreground">
          Number of days in the future
        </p>
      </div>
    </div>

    <!-- Durations -->
    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <Label>Durations</Label>
        <Button size="sm" variant="outline" @click="addDuration">
          <Plus class="w-4 h-4 mr-1" />
          Add Duration
        </Button>
      </div>

      <div
        v-if="!config.durations || config.durations.length === 0"
        class="p-4 border rounded-lg text-center text-sm text-muted-foreground"
      >
        No durations configured. Add a duration to get started.
      </div>

      <draggable
        v-else
        :model-value="config.durations || []"
        :animation="200"
        handle=".duration-drag-handle"
        item-key="index"
        class="space-y-2"
        @update:model-value="handleDurationsReorder"
      >
        <template #item="{ element: duration, index }">
          <div class="flex gap-2 p-3 border rounded-lg">
            <div
              class="duration-drag-handle flex items-center cursor-move p-1"
              aria-label="Drag to reorder"
              role="button"
              tabindex="0"
            >
              <GripVertical class="w-4 h-4 text-muted-foreground/60" />
            </div>
            <Input
              :model-value="duration.label"
              placeholder="Label (e.g., 30min)"
              class="flex-1"
              @update:model-value="
                (value) => updateDuration(index, 'label', value)
              "
            />
            <Input
              type="number"
              :model-value="duration.value"
              placeholder="Minutes"
              class="w-32"
              @update:model-value="
                (value) => updateDuration(index, 'value', value)
              "
            />
            <Button size="icon" variant="ghost" @click="removeDuration(index)">
              <Trash2 class="w-4 h-4" />
            </Button>
          </div>
        </template>
      </draggable>
    </div>

    <!-- Date Field Conditions -->
    <div class="space-y-2">
      <h4 class="text-sm font-medium">Date Field Conditions</h4>
      <ConditionBuilder
        :conditions="config.dateConditions"
        :available-steps="availableSteps"
        :current-step-id="currentStepId"
        @update="handleDateConditionsUpdate"
      />
    </div>

    <!-- Duration Field Conditions -->
    <div class="space-y-2">
      <h4 class="text-sm font-medium">Duration Field Conditions</h4>
      <ConditionBuilder
        :conditions="config.durationConditions"
        :available-steps="availableSteps"
        :current-step-id="currentStepId"
        @update="handleDurationConditionsUpdate"
      />
    </div>
  </div>
</template>
