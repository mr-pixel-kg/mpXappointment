<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import draggable from "vuedraggable";
import {
  Save,
  Loader2,
  FileText,
  Plus,
  Settings,
  ArrowLeft,
  AlertTriangle,
} from "lucide-vue-next";

import StepEditor from "./form-builder/StepEditor.vue";
import FormStatsHeader from "./form-builder/FormStatsHeader.vue";
import AddStepHeader from "./form-builder/AddStepHeader.vue";

import { StepType, FormTemplate } from "@/services/forms.service";
import { useFormBuilderStore } from "@/stores/form-builder.store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const route = useRoute();
const router = useRouter();
const formBuilderStore = useFormBuilderStore();

const {
  formDefinition,
  loading,
  saving,
  error,
  hasChanges,
  validationErrors,
  totalFields,
  selectedStepIndex,
} = storeToRefs(formBuilderStore);

const {
  loadForm,
  saveForm,
  updateFormTitle,
  updateFormDescription,
  addStep,
  selectStep,
  resetForm,
} = formBuilderStore;

const showSettings = ref(false);
const showUnsavedWarning = ref(false);

const formId = computed(() => route.params.formId as string);
const orgId = computed(() => route.params.orgId as string);

const stepCount = computed(() => formDefinition.value?.steps.length || 0);
const dynamicSteps = computed(
  () =>
    formDefinition.value?.steps.filter(
      (step) => step.type === StepType.DYNAMIC,
    ) || [],
);
const templateSteps = computed(
  () =>
    formDefinition.value?.steps.filter(
      (step) => step.type === StepType.TEMPLATE,
    ) || [],
);

async function handleSave() {
  try {
    await saveForm();
    toast.success("Form saved successfully");
  } catch {
    if (validationErrors.value.length > 0) {
      toast.error("Please fix validation errors before saving");
    } else {
      toast.error("Failed to save form");
    }
  }
}

function handleAddStep(
  type: StepType = StepType.DYNAMIC,
  templateName?: FormTemplate,
) {
  addStep(type, templateName);
}

function handleBackToForms() {
  if (hasChanges.value) {
    showUnsavedWarning.value = true;
  } else {
    router.push({
      name: "form-manager",
      params: { orgId: orgId.value },
    });
  }
}

function confirmLeave() {
  showUnsavedWarning.value = false;
  router.push({
    name: "form-manager",
    params: { orgId: orgId.value },
  });
}

function cancelLeave() {
  showUnsavedWarning.value = false;
}

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (hasChanges.value) {
    event.preventDefault();
    event.returnValue = "";
    return "";
  }
  return undefined;
}

onMounted(() => {
  if (formId.value) {
    loadForm();
  }
  window.addEventListener("beforeunload", handleBeforeUnload);
});

onBeforeUnmount(() => {
  window.removeEventListener("beforeunload", handleBeforeUnload);
  resetForm();
});
</script>

<template>
  <div class="form-builder min-h-screen bg-gray-50">
    <!-- Header -->
    <div class="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div class="max-w-7xl mx-auto px-6 py-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-4">
            <Button variant="ghost" size="sm" @click="handleBackToForms">
              <ArrowLeft class="w-4 h-4 mr-2" />
              Back to Forms
            </Button>

            <div class="border-l border-gray-200 pl-4">
              <h1 class="text-xl font-semibold text-gray-900">
                {{ formDefinition?.title || "Loading..." }}
              </h1>
              <p class="text-sm text-gray-500 font-mono">
                {{ formDefinition?.formId }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <Button variant="outline" size="sm" @click="showSettings = true">
              <Settings class="w-4 h-4 mr-2" />
              Settings
            </Button>

            <Button
              :disabled="!hasChanges || saving"
              size="sm"
              @click="handleSave"
            >
              <Loader2 v-if="saving" class="w-4 h-4 mr-2 animate-spin" />
              <Save v-else class="w-4 h-4 mr-2" />
              {{ saving ? "Saving..." : "Save" }}
            </Button>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center py-24">
      <div class="text-center">
        <div
          class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"
        ></div>
        <p class="text-gray-600">Loading form...</p>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="max-w-4xl mx-auto px-6 py-8">
      <Alert variant="destructive">
        <AlertTriangle class="h-4 w-4" />
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>
    </div>

    <!-- Form Builder Content -->
    <div v-else-if="formDefinition" class="max-w-7xl mx-auto px-6 py-8">
      <div class="space-y-8">
        <!-- Form Stats -->
        <FormStatsHeader
          :total-steps="stepCount"
          :total-fields="totalFields"
          :dynamic-steps="dynamicSteps.length"
          :template-steps="templateSteps.length"
        />

        <!-- Validation Errors -->
        <Alert v-if="validationErrors.length > 0" variant="destructive">
          <AlertTriangle class="h-4 w-4" />
          <AlertDescription>
            <div class="font-medium mb-2">Please fix the following errors:</div>
            <ul class="list-disc list-inside space-y-1">
              <li v-for="err in validationErrors" :key="err" class="text-sm">
                {{ error }}
              </li>
            </ul>
          </AlertDescription>
        </Alert>

        <!-- Add Step Controls -->
        <AddStepHeader @add-step="handleAddStep" />

        <!-- Form Steps -->
        <div v-if="formDefinition.steps.length > 0" class="space-y-6">
          <draggable
            v-model="formDefinition.steps"
            handle=".drag-handle"
            class="space-y-6"
            item-key="stepId"
          >
            <template #item="{ element: step, index }">
              <StepEditor
                :key="step.stepId"
                :step-index="index"
                :is-selected="selectedStepIndex === index"
                @select="selectStep(index)"
              />
            </template>
          </draggable>
        </div>

        <!-- Empty State -->
        <Card
          v-else
          class="text-center py-16 bg-white border-2 border-dashed border-gray-300"
        >
          <CardContent class="pt-6">
            <FileText class="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 class="text-xl font-medium text-gray-900 mb-2">
              No steps in this form yet
            </h3>
            <p class="text-gray-600 mb-6 max-w-md mx-auto">
              Get started by adding your first step. You can create dynamic
              steps with custom fields or use pre-built templates.
            </p>
            <div class="flex items-center justify-center gap-3">
              <Button @click="handleAddStep(StepType.DYNAMIC)">
                <Plus class="w-4 h-4 mr-2" />
                Add Dynamic Step
              </Button>
              <Button
                variant="outline"
                @click="
                  handleAddStep(
                    StepType.TEMPLATE,
                    FormTemplate.DATE_TIME_PICKER,
                  )
                "
              >
                <Plus class="w-4 h-4 mr-2" />
                Add Template Step
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

    <!-- Form Settings Dialog -->
    <Dialog v-model:open="showSettings">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Form Settings</DialogTitle>
          <DialogDescription> Configure basic form settings </DialogDescription>
        </DialogHeader>

        <div v-if="formDefinition" class="space-y-4">
          <div class="space-y-2">
            <Label for="form-title">Form Title</Label>
            <Input
              id="form-title"
              :model-value="formDefinition.title"
              placeholder="Enter form title"
              @update:model-value="updateFormTitle"
            />
          </div>

          <div class="space-y-2">
            <Label for="form-description">Description</Label>
            <Textarea
              id="form-description"
              :model-value="formDefinition.description || ''"
              placeholder="Optional form description"
              rows="3"
              @update:model-value="updateFormDescription"
            />
          </div>

          <div class="space-y-2">
            <Label>Form ID</Label>
            <div class="text-sm font-mono bg-gray-100 p-2 rounded border">
              {{ formDefinition.formId }}
            </div>
            <p class="text-xs text-gray-500">
              Form ID cannot be changed after creation
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button @click="showSettings = false">Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Unsaved Changes Warning -->
    <Dialog v-model:open="showUnsavedWarning">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Unsaved Changes</DialogTitle>
          <DialogDescription>
            You have unsaved changes. Are you sure you want to leave without
            saving?
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" @click="cancelLeave"> Cancel </Button>
          <Button variant="destructive" @click="confirmLeave">
            Leave Without Saving
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
