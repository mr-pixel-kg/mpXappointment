<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import draggable from "vuedraggable";
import {
  GripVertical,
  Trash2,
  Plus,
  Layers,
  Zap,
  Eye,
  EyeOff,
} from "lucide-vue-next";

import FieldEditor from "./FieldEditor.vue";
import TemplateStepEditor from "./TemplateStepEditor.vue";

import { useFormBuilderStore } from "@/stores/form-builder.store";
import { StepType, FormTemplate, FieldType } from "@/services/forms.service";
import formsService from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

const props = defineProps<{
  stepIndex: number;
  isSelected?: boolean;
}>();

const emit = defineEmits<{
  select: [];
}>();

const formBuilderStore = useFormBuilderStore();
const { formDefinition } = storeToRefs(formBuilderStore);
const { removeStep, updateStep, addField, selectStep, selectField } =
  formBuilderStore;

const showFields = ref(true);
const showDeleteDialog = ref(false);

const step = computed(() => {
  if (!formDefinition.value?.steps[props.stepIndex]) {
    return null;
  }
  return formDefinition.value.steps[props.stepIndex];
});

const isDynamicStep = computed(() => step.value?.type === StepType.DYNAMIC);
const isTemplateStep = computed(() => step.value?.type === StepType.TEMPLATE);

const fieldCount = computed(() => step.value?.fields.length || 0);

const stepTypeOptions = computed(() => [
  {
    value: StepType.DYNAMIC,
    label: "Dynamic Step",
    description: "Custom fields with full control",
    icon: Layers,
  },
  {
    value: StepType.TEMPLATE,
    label: "Template Step",
    description: "Pre-built specialized components",
    icon: Zap,
  },
]);

const templateOptions = computed(() => {
  return Object.values(FormTemplate).map((template) => ({
    value: template,
    label: formsService.getTemplateLabel(template),
  }));
});

const fieldTypeOptions = computed(() => {
  return Object.values(FieldType).map((type) => ({
    value: type,
    label: formsService.getFieldTypeLabel(type),
  }));
});

function updateStepProperty<K extends keyof typeof step.value>(
  key: K,
  value: any,
) {
  if (!step.value) return;
  updateStep(props.stepIndex, { [key]: value });
}

function updateStepType(newType: StepType) {
  if (!step.value) return;

  const updates: any = { type: newType };

  if (newType === StepType.TEMPLATE) {
    updates.templateName = FormTemplate.DATE_TIME_PICKER;
    updates.templateConfig = {};
  } else if (newType === StepType.DYNAMIC) {
    updates.templateName = undefined;
    updates.templateConfig = undefined;
  }

  updateStep(props.stepIndex, updates);
}

function updateTemplateName(templateName: FormTemplate) {
  updateStepProperty("templateName", templateName);
  updateStepProperty("templateConfig", {});
}

function updateTemplateConfig(config: Record<string, any>) {
  updateStepProperty("templateConfig", config);
}

function handleAddField(fieldType: FieldType = FieldType.TEXT) {
  addField(props.stepIndex, fieldType);
}

function handleDeleteStep() {
  removeStep(props.stepIndex);
  showDeleteDialog.value = false;
}

function handleSelect() {
  selectStep(props.stepIndex);
  emit("select");
}

function handleFieldSelect(fieldIndex: number) {
  selectField(props.stepIndex, fieldIndex);
}
</script>

<template>
  <Card
    class="step-editor transition-all duration-200"
    :class="{
      'ring-2 ring-blue-500 shadow-lg': isSelected,
      'hover:shadow-md': !isSelected,
    }"
  >
    <CardHeader class="pb-4">
      <div class="flex items-start justify-between">
        <div class="flex items-center gap-3 flex-1" @click="handleSelect">
          <div class="drag-handle cursor-grab hover:cursor-grabbing">
            <GripVertical class="w-5 h-5 text-gray-400" />
          </div>

          <div class="flex-1 cursor-pointer">
            <div class="flex items-center gap-2 mb-1">
              <component
                :is="isDynamicStep ? Layers : Zap"
                class="w-4 h-4 text-gray-500"
              />
              <CardTitle class="text-lg font-medium">
                {{ step?.title || "Untitled Step" }}
              </CardTitle>
            </div>

            <div class="flex items-center gap-3">
              <p class="text-sm text-gray-500 font-mono">
                {{ step?.stepId }}
              </p>

              <Badge variant="outline" class="text-xs">
                {{ isDynamicStep ? "Dynamic" : "Template" }}
              </Badge>

              <Badge
                v-if="isTemplateStep && step?.templateName"
                variant="secondary"
                class="text-xs"
              >
                {{ formsService.getTemplateLabel(step.templateName) }}
              </Badge>

              <Badge variant="secondary" class="text-xs">
                {{ fieldCount }} field{{ fieldCount !== 1 ? "s" : "" }}
              </Badge>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <Button variant="ghost" size="sm" @click="showFields = !showFields">
            <Eye v-if="showFields" class="w-4 h-4" />
            <EyeOff v-else class="w-4 h-4" />
          </Button>

          <Button variant="ghost" size="sm" @click="showDeleteDialog = true">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>
      </div>
    </CardHeader>

    <CardContent v-show="showFields" class="space-y-6">
      <!-- Step Configuration -->
      <div class="space-y-4">
        <!-- Basic Properties -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="step-id">Step ID</Label>
            <Input
              id="step-id"
              :model-value="step?.stepId || ''"
              placeholder="step_name"
              class="font-mono text-sm"
              @update:model-value="
                (value) => updateStepProperty('stepId', value)
              "
            />
          </div>

          <div class="space-y-2">
            <Label for="step-title">Step Title</Label>
            <Input
              id="step-title"
              :model-value="step?.title || ''"
              placeholder="Step Title"
              @update:model-value="
                (value) => updateStepProperty('title', value)
              "
            />
          </div>
        </div>

        <div class="space-y-2">
          <Label for="step-description">Description (Optional)</Label>
          <Textarea
            id="step-description"
            :model-value="step?.description || ''"
            placeholder="Describe what this step is for..."
            rows="2"
            @update:model-value="
              (value) => updateStepProperty('description', value)
            "
          />
        </div>

        <!-- Step Type Selection -->
        <div class="space-y-2">
          <Label>Step Type</Label>
          <Select
            :model-value="step?.type || StepType.DYNAMIC"
            @update:model-value="updateStepType"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="option in stepTypeOptions"
                :key="option.value"
                :value="option.value"
              >
                <div class="flex items-center gap-2">
                  <component :is="option.icon" class="w-4 h-4" />
                  <div>
                    <div class="font-medium">{{ option.label }}</div>
                    <div class="text-xs text-gray-500">
                      {{ option.description }}
                    </div>
                  </div>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <!-- Template Selection (for template steps) -->
        <div v-if="isTemplateStep" class="space-y-2">
          <Label>Template Type</Label>
          <Select
            :model-value="step?.templateName || FormTemplate.DATE_TIME_PICKER"
            @update:model-value="updateTemplateName"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="option in templateOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <!-- Template Configuration (for template steps) -->
      <div v-if="isTemplateStep && step?.templateName">
        <TemplateStepEditor
          :template-name="step.templateName"
          :template-config="step.templateConfig || {}"
          @update:template-config="updateTemplateConfig"
        />
      </div>

      <!-- Dynamic Fields (for dynamic steps) -->
      <div v-if="isDynamicStep" class="space-y-4">
        <div class="flex items-center justify-between">
          <Label class="text-base font-medium">Fields</Label>

          <div class="flex items-center gap-2">
            <Select
              placeholder="Add field..."
              @update:model-value="handleAddField"
            >
              <SelectTrigger class="w-40">
                <Plus class="w-4 h-4 mr-2" />
                Add Field
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="option in fieldTypeOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <!-- Fields List -->
        <div v-if="fieldCount > 0" class="space-y-4">
          <draggable
            v-model="step.fields"
            handle=".drag-handle"
            class="space-y-4"
            item-key="fieldId"
          >
            <template #item="{ element: field, index }">
              <FieldEditor
                :key="field.fieldId"
                :step-index="stepIndex"
                :field-index="index"
                @select="handleFieldSelect(index)"
              />
            </template>
          </draggable>
        </div>

        <!-- Empty State -->
        <div
          v-else
          class="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg"
        >
          <Layers class="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p class="text-gray-600 mb-4">No fields in this step yet</p>
          <Button size="sm" @click="handleAddField()">
            <Plus class="w-4 h-4 mr-2" />
            Add First Field
          </Button>
        </div>
      </div>
    </CardContent>

    <!-- Delete Confirmation Dialog -->
    <Dialog v-model:open="showDeleteDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Step</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete "{{ step?.title || "this step" }}"?
            This will also delete all {{ fieldCount }} field{{
              fieldCount !== 1 ? "s" : ""
            }}
            in this step. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" @click="showDeleteDialog = false">
            Cancel
          </Button>
          <Button variant="destructive" @click="handleDeleteStep">
            <Trash2 class="w-4 h-4 mr-2" />
            Delete Step
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </Card>
</template>
