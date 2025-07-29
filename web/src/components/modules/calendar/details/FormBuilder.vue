<script setup lang="ts">
import { computed, onMounted } from "vue";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import draggable from "vuedraggable";
import { Save, Loader2, FileText, Plus } from "lucide-vue-next";

import StepEditor from "./form-builder/StepEditor.vue";
import FormStatsHeader from "./form-builder/FormStatsHeader.vue";
import AddStepHeader from "./form-builder/AddStepHeader.vue";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useFormStore } from "@/stores/form-builder.store.ts";
import { CommonFormStepName } from "@/services/calendar.service";

const formStore = useFormStore();
const { steps, loading, saving, error, hasChanges } = storeToRefs(formStore);
const { loadForm, saveForm, addStep } = formStore;

const totalFields = computed(() =>
  steps.value.reduce((sum, step) => sum + step.fields.length, 0),
);
const commonStepsCount = computed(
  () =>
    steps.value.filter(
      (step) =>
        step.stepName === CommonFormStepName.PersonalInformation ||
        step.stepName === CommonFormStepName.DateTimePicker,
    ).length,
);

async function handleSave() {
  try {
    await saveForm();
    toast.success("Form saved successfully");
  } catch {
    toast.error("Failed to save form");
  }
}

onMounted(() => loadForm());
</script>

<template>
  <div class="form-builder p-6 space-y-6">
    <div
      class="flex items-center justify-between border-b border-gray-200 pb-4"
    >
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Form Builder</h1>
        <p class="text-gray-600 mt-1">
          Create form steps for appointment bookings
        </p>
      </div>
      <Button :disabled="!hasChanges || saving" size="sm" @click="handleSave">
        <Loader2 v-if="saving" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 mr-2" />
        {{ saving ? "Saving..." : "Save Changes" }}
      </Button>
    </div>

    <FormStatsHeader
      :total-steps="steps.length"
      :total-fields="totalFields"
      :common-steps="commonStepsCount"
    />

    <div v-if="loading" class="flex items-center justify-center py-12">
      <span class="text-sm text-gray-600">Loading</span>
    </div>

    <Alert v-if="error" variant="destructive" class="mb-6">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <div v-if="!loading" class="space-y-6">
      <AddStepHeader />

      <div v-if="steps.length > 0" class="space-y-6">
        <draggable
          v-model="steps"
          handle=".drag-handle"
          class="space-y-6"
          item-key=""
        >
          <template #item="{ index }">
            <StepEditor :key="`step-${index}`" :step-index="index" />
          </template>
        </draggable>
      </div>

      <Card
        v-else
        class="text-center py-12 bg-gray-50 border-2 border-dashed border-gray-300"
      >
        <CardContent class="pt-6">
          <FileText class="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 class="text-lg font-medium text-gray-900 mb-2">
            No form steps yet
          </h3>
          <p class="text-gray-600 mb-4">
            Get started by adding your first step
          </p>
          <Button @click="addStep()">
            <Plus class="w-4 h-4 mr-2" />
            Add First Step
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
