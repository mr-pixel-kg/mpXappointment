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
  Settings,
  ArrowLeft,
  AlertTriangle,
  Eye,
  EyeOff,
  GripVertical,
} from "lucide-vue-next";

import StepEditor from "./form-builder/StepEditor.vue";
import FormStatsHeader from "./form-builder/FormStatsHeader.vue";
import AddStepHeader from "./form-builder/AddStepHeader.vue";

import { StepTemplateType } from "@/services/forms.service";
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
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

const route = useRoute();
const router = useRouter();
const formBuilderStore = useFormBuilderStore();

const {
  form,
  loading,
  saving,
  error,
  hasChanges,
  validationErrors,
  selectedStepIndex,
  templates,
  draggableSteps,
} = storeToRefs(formBuilderStore);

const {
  loadForm,
  loadTemplates,
  saveForm,
  publishForm,
  unpublishForm,
  updateFormName,
  updateFormDescription,
  toggleFormActive,
  addStep,
  selectStep,
  resetForm,
} = formBuilderStore;

const showSettings = ref(false);
const showUnsavedWarning = ref(false);

const formId = computed(() => route.params.formId as string);
const orgId = computed(() => route.params.orgId as string);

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

async function handlePublish() {
  try {
    await publishForm();
    toast.success("Form published successfully");
  } catch {
    toast.error("Failed to publish form");
  }
}

async function handleUnpublish() {
  try {
    await unpublishForm();
    toast.success("Form unpublished successfully");
  } catch {
    toast.error("Failed to unpublish form");
  }
}

function handleAddStep(template?: StepTemplateType) {
  addStep(template);
}

function handleBackClick() {
  if (hasChanges.value) {
    showUnsavedWarning.value = true;
  } else {
    navigateBack();
  }
}

function navigateBack() {
  router.push(`/dashboard/organization/${orgId.value}/forms`);
}

function discardChanges() {
  showUnsavedWarning.value = false;
  navigateBack();
}

async function saveAndNavigateBack() {
  await handleSave();
  showUnsavedWarning.value = false;
  navigateBack();
}

onMounted(async () => {
  await loadTemplates();
  if (formId.value) {
    await loadForm();
  }
});

onBeforeUnmount(() => {
  resetForm();
});

const beforeunload = (e: BeforeUnloadEvent) => {
  if (hasChanges.value) {
    e.preventDefault();
  }
};

onMounted(() => {
  window.addEventListener("beforeunload", beforeunload);
});

onBeforeUnmount(() => {
  window.removeEventListener("beforeunload", beforeunload);
});
</script>

<template>
  <div class="h-full p-4 lg:p-6">
    <div class="h-full flex flex-col gap-4 lg:gap-6">
      <Card
        class="flex-shrink-0 py-0 space-y-0"
        role="banner"
        aria-label="Form builder header"
      >
        <CardContent class="p-4 lg:p-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 lg:gap-4 min-w-0 flex-1">
              <Button
                variant="ghost"
                size="sm"
                aria-label="Go back to form list"
                @click="handleBackClick"
              >
                <ArrowLeft class="h-4 w-4" />
                <span class="hidden sm:inline">Back</span>
              </Button>

              <div class="flex items-center gap-2 min-w-0 flex-1">
                <FileText class="h-5 w-5 flex-shrink-0" />
                <div class="min-w-0 flex-1">
                  <h1 class="text-lg font-semibold truncate">
                    {{ form?.name || "Loading..." }}
                  </h1>
                  <div
                    class="hidden sm:flex items-center gap-2 text-sm text-muted-foreground"
                  ></div>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1 lg:gap-2 flex-shrink-0">
              <Button variant="outline" size="sm" @click="showSettings = true">
                <Settings class="h-4 w-4" />
                <span class="hidden md:inline">Settings</span>
              </Button>

              <Button
                v-if="form?.isPublished"
                variant="outline"
                size="sm"
                :disabled="saving"
                @click="handleUnpublish"
              >
                <EyeOff class="h-4 w-4" />
                <span class="hidden md:inline">Unpublish</span>
              </Button>

              <Button
                v-else
                variant="outline"
                size="sm"
                :disabled="saving || !form"
                @click="handlePublish"
              >
                <Eye class="h-4 w-4" />
                <span class="hidden md:inline">Publish</span>
              </Button>

              <Button
                :disabled="saving || !hasChanges"
                size="sm"
                @click="handleSave"
              >
                <Loader2 v-if="saving" class="h-4 w-4 animate-spin" />
                <Save v-else class="h-4 w-4" />
                <span class="hidden sm:inline">Save</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div v-if="loading" class="flex-1 flex items-center justify-center">
        <Card class="py-0">
          <CardContent class="p-8">
            <div class="flex items-center gap-2">
              <Loader2 class="h-5 w-5 animate-spin" />
              <span>Loading form...</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div v-else-if="error" class="flex-1 flex items-center justify-center">
        <Card class="py-0">
          <CardContent class="p-8">
            <Alert>
              <AlertTriangle class="h-4 w-4" />
              <AlertDescription>{{ error }}</AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>

      <div v-else-if="form" class="flex-1 flex gap-4 lg:gap-6 overflow-visible">
        <Card
          class="w-80 lg:w-80 py-0 md:w-72 sm:w-64 flex-shrink-0"
          role="complementary"
          aria-label="Form steps and configuration"
        >
          <CardContent class="p-0 h-full">
            <div class="flex h-full flex-col">
              <FormStatsHeader v-if="form?.id" :form-id="form.id" />

              <AddStepHeader :templates="templates" @add-step="handleAddStep" />

              <div class="flex-1 overflow-y-auto p-4">
                <div class="space-y-2">
                  <draggable
                    v-model="draggableSteps"
                    :animation="200"
                    handle=".drag-handle"
                    item-key="id"
                    class="space-y-2"
                  >
                    <template #item="{ element: step, index }">
                      <Card
                        :class="[
                          'cursor-pointer transition-colors',
                          selectedStepIndex === index
                            ? 'ring-1 ring-primary'
                            : 'hover:bg-muted/50',
                        ]"
                        @click="selectStep(index)"
                      >
                        <CardContent class="p-3">
                          <div class="flex items-start gap-2">
                            <div class="drag-handle cursor-move p-1">
                              <GripVertical
                                class="w-4 h-4 text-muted-foreground/60"
                              />
                            </div>

                            <div class="flex-1 min-w-0">
                              <div class="flex items-center gap-2">
                                <h3 class="font-medium truncate">
                                  {{ step.title }}
                                </h3>
                                <Badge
                                  v-if="step.template"
                                  variant="secondary"
                                  class="h-4 px-1 text-xs"
                                >
                                  Template
                                </Badge>
                              </div>

                              <p
                                v-if="step.description"
                                class="text-sm text-muted-foreground truncate mt-1"
                              >
                                {{ step.description }}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </template>
                  </draggable>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          class="flex-1 py-0 min-w-0 overflow-hidden"
          role="main"
          aria-label="Form step editor"
        >
          <CardContent class="p-0 h-full">
            <div class="h-full flex flex-col">
              <StepEditor v-if="selectedStepIndex !== null" />

              <div v-else class="flex-1 flex items-center justify-center p-6">
                <div class="text-center max-w-md">
                  <FileText
                    class="mx-auto h-12 w-12 text-muted-foreground/40"
                    aria-hidden="true"
                  />
                  <h3 class="mt-4 text-lg font-medium">
                    Select a step to edit
                  </h3>
                  <p class="mt-2 text-sm text-muted-foreground">
                    Choose a step from the sidebar to start editing its content.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card
        v-if="validationErrors.length > 0"
        class="flex-shrink-0 border-destructive"
      >
        <CardContent class="p-4">
          <Alert>
            <AlertTriangle class="h-4 w-4" />
            <AlertDescription>
              <div class="space-y-1">
                <p class="font-medium">Please fix the following errors:</p>
                <ul class="list-disc list-inside space-y-0.5 text-sm">
                  <li v-for="err in validationErrors" :key="err">
                    {{ err }}
                  </li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Dialog v-model:open="showSettings">
        <DialogContent class="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Form Settings</DialogTitle>
            <DialogDescription>
              Configure your form's basic information and behavior.
            </DialogDescription>
          </DialogHeader>

          <div class="space-y-6">
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label for="form-name">Form Name</Label>
                <Input
                  id="form-name"
                  :model-value="form?.name"
                  placeholder="Enter form name"
                  @update:model-value="(value) => updateFormName(String(value))"
                />
              </div>
            </div>

            <div class="space-y-2">
              <Label for="form-description">Description</Label>
              <Textarea
                id="form-description"
                :model-value="form?.description"
                placeholder="Enter form description"
                rows="3"
                @update:model-value="
                  (value: string | number) =>
                    updateFormDescription(String(value))
                "
              />
            </div>

            <div class="flex items-center justify-between">
              <div>
                <Label>Active Form</Label>
                <p class="text-sm text-muted-foreground">
                  Inactive forms cannot receive submissions
                </p>
              </div>
              <Switch
                :checked="form?.isActive"
                @update:checked="toggleFormActive"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" @click="showSettings = false">
              Cancel
            </Button>
            <Button @click="showSettings = false"> Save Settings </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <!-- Unsaved Changes Warning -->
      <Dialog v-model:open="showUnsavedWarning">
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You have unsaved changes that will be lost if you leave this page.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" @click="showUnsavedWarning = false">
              Cancel
            </Button>
            <Button variant="destructive" @click="discardChanges">
              Discard Changes
            </Button>
            <Button @click="saveAndNavigateBack"> Save & Continue </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  </div>
</template>
