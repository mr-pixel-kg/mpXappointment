<template>
  <div class="p-6 space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold">Form Builder</h1>
        <p class="text-gray-600">Create and manage form steps</p>
      </div>
      <div class="flex items-center gap-3">
        <Button
          :disabled="saving || !hasChanges"
          class="min-w-[120px]"
          @click="saveSchema"
        >
          <Loader2 v-if="saving" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 mr-2" />
          {{ saving ? "Saving..." : "Save Schema" }}
        </Button>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card class="p-4">
        <div class="flex items-center">
          <div class="p-2 bg-blue-100 rounded-lg">
            <Layers class="w-5 h-5 text-blue-600" />
          </div>
          <div class="ml-3">
            <p class="text-sm text-gray-600">Total Steps</p>
            <p class="text-xl font-semibold">{{ steps.length }}</p>
          </div>
        </div>
      </Card>

      <Card class="p-4">
        <div class="flex items-center">
          <div class="p-2 bg-green-100 rounded-lg">
            <Settings class="w-5 h-5 text-green-600" />
          </div>
          <div class="ml-3">
            <p class="text-sm text-gray-600">Total Fields</p>
            <p class="text-xl font-semibold">{{ totalFields }}</p>
          </div>
        </div>
      </Card>

      <Card class="p-4">
        <div class="flex items-center">
          <div class="p-2 bg-purple-100 rounded-lg">
            <Zap class="w-5 h-5 text-purple-600" />
          </div>
          <div class="ml-3">
            <p class="text-sm text-gray-600">Common Steps</p>
            <p class="text-xl font-semibold">{{ commonStepsCount }}</p>
          </div>
        </div>
      </Card>
    </div>

    <div class="space-y-6">
      <StepActions
        v-model:selected-common-step="selectedCommonStep"
        :common-step-options="availableCommonSteps"
        @add-common-step="addCommonStep"
        @add-custom-step="addCustomStep"
      />

      <draggable
        v-model="steps"
        :animation="300"
        item-key="id"
        handle=".drag-handle"
        class="space-y-6"
        @start="drag = true"
        @end="drag = false"
      >
        <template #item="{ element: step, index }">
          <div :key="`step-${index}`" class="relative">
            <StepEditor
              v-if="step"
              :step="step"
              :step-index="index"
              :is-first="index === 0"
              :is-last="index === steps.length - 1"
              :is-common-step="isCommonStep(step?.stepName)"
              @update-step="updateStep"
              @remove-step="removeStep"
              @move-step="moveStep"
              @duplicate-step="duplicateStep"
            />
          </div>
        </template>
      </draggable>

      <Card
        v-if="steps.length === 0"
        class="text-center py-12 bg-gray-50 border-2 border-dashed border-gray-300"
      >
        <CardContent>
          <FileText class="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 class="text-lg font-medium text-gray-900 mb-2">
            No steps created yet
          </h3>
          <p class="text-gray-600 mb-4">
            Get started by adding your first step
          </p>
          <Button class="mr-2" @click="addCustomStep">
            <Plus class="w-4 h-4 mr-2" />
            Add Custom Step
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";
import {
  Save,
  Loader2,
  Layers,
  Settings,
  Zap,
  FileText,
  Plus,
} from "lucide-vue-next";
import draggable from "vuedraggable";

import StepActions from "./form-builder/StepActions.vue";
import StepEditor from "./form-builder/StepEditor.vue";

import { Button } from "@/components/ui/button";
import {
  CommonFormStepName,
  commonStepOptions,
} from "@/services/calendar.service";
import { useFormBuilder } from "@/stores/form-builder.store.ts";
import { Card, CardContent } from "@/components/ui/card";
const route = useRoute();
const calendarId = route.params.calendarId as string;
const organizationId = route.params.orgId as string;
const drag = ref(false);
const {
  steps,
  selectedCommonStep,
  saving,
  hasChanges,
  addCommonStep,
  addCustomStep,
  updateStep,
  removeStep,
  moveStep,
  duplicateStep,
  loadSchema,
  saveSchema: saveSchemaComposable,
} = useFormBuilder(organizationId, calendarId);

const totalFields = computed(() => {
  return steps.value.reduce((total, step) => total + step.fields.length, 0);
});

const commonStepsCount = computed(() => {
  return steps.value.filter((step) => isCommonStep(step.stepName)).length;
});

const availableCommonSteps = computed(() => {
  const usedCommonSteps = steps.value
    .filter((step) => isCommonStep(step.stepName))
    .map((step) => step.stepName);

  return commonStepOptions.filter(
    (option) => !usedCommonSteps.includes(option.value as CommonFormStepName),
  );
});

const isCommonStep = (stepName: string) => {
  return Object.values(CommonFormStepName).includes(
    stepName as CommonFormStepName,
  );
};

const saveSchema = async () => {
  try {
    await saveSchemaComposable();
    toast.success("Form schema saved successfully!");
  } catch (error) {
    console.error("Failed to save schema:", error);
    toast.error("Failed to save form schema.");
  }
};

onMounted(async () => {
  try {
    await loadSchema();
  } catch (error) {
    console.error("Failed to load schema:", error);
    toast.error("Failed to load calendar schema.");
  }
});
</script>
