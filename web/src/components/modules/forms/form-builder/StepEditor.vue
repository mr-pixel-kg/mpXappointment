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
  Settings,
  Eye,
  EyeOff,
} from "lucide-vue-next";

import FieldEditor from "./FieldEditor.vue";
import TemplateStepEditor from "./TemplateStepEditor.vue";

import { useFormBuilderStore } from "@/stores/form-builder.store";
import { StepTemplateType, FieldType } from "@/services/forms.service";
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
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const formBuilderStore = useFormBuilderStore();
const { currentStep, selectedStepIndex, selectedFieldIndex, templates } =
  storeToRefs(formBuilderStore);

const {
  removeStep,
  updateStepTitle,
  updateStepDescription,
  updateStepTemplate,
  addField,
  selectField,
  removeField,
} = formBuilderStore;

const showFields = ref(true);
const showDeleteDialog = ref(false);
const showStepSettings = ref(false);

const isTemplateStep = computed(() => !!currentStep.value?.template);
const isCustomStep = computed(() => !currentStep.value?.template);
const fieldCount = computed(() => currentStep.value?.fields?.length || 0);

const fieldTypeOptions = computed(() => {
  return Object.values(FieldType).map((type) => ({
    value: type,
    label: formsService.getFieldTypeLabel(type),
  }));
});

function updateStepType(template?: StepTemplateType) {
  if (selectedStepIndex.value === null) return;
  updateStepTemplate(selectedStepIndex.value, template);
}

function handleAddField(value: any) {
  if (selectedStepIndex.value === null) return;
  const fieldType = (value as FieldType) || FieldType.TEXT;
  addField(selectedStepIndex.value, fieldType);
}

function handleDeleteStep() {
  if (selectedStepIndex.value === null) return;
  removeStep(selectedStepIndex.value);
  showDeleteDialog.value = false;
}

function handleFieldSelect(fieldIndex: number) {
  if (selectedStepIndex.value === null) return;
  selectField(selectedStepIndex.value, fieldIndex);
}

function handleRemoveField(fieldIndex: number) {
  if (selectedStepIndex.value === null) return;
  removeField(selectedStepIndex.value, fieldIndex);
}
</script>

<template>
  <div v-if="currentStep" class="h-full flex flex-col min-h-0">
    <div class="border-b bg-background p-6">
      <div class="flex items-start justify-between gap-4">
        <div class="flex items-center gap-3 flex-1">
          <div
            class="w-10 h-10 rounded-lg bg-muted flex items-center justify-center"
          >
            <component
              :is="isTemplateStep ? Zap : Layers"
              class="w-5 h-5"
              :class="isTemplateStep ? 'text-amber-600' : 'text-violet-600'"
            />
          </div>

          <div class="flex-1">
            <div class="flex items-center gap-2 mb-2">
              <Badge
                :variant="isTemplateStep ? 'default' : 'secondary'"
                class="text-xs"
              >
                {{ isTemplateStep ? "Template" : "Custom" }}
              </Badge>

              <Badge
                v-if="isTemplateStep && currentStep.template"
                variant="outline"
                class="text-xs"
              >
                {{ formsService.getTemplateLabel(currentStep.template) }}
              </Badge>
            </div>

            <Input
              :model-value="currentStep.title"
              placeholder="Step title"
              class="text-lg font-semibold h-8 border-none bg-transparent p-0 focus-visible:ring-0"
              @update:model-value="
                (value) => updateStepTitle(selectedStepIndex!, String(value))
              "
            />
          </div>
        </div>

        <div class="flex items-center gap-2">
          <Button variant="outline" size="sm" @click="showStepSettings = true">
            <Settings class="w-4 h-4" />
          </Button>

          <Button variant="outline" size="sm" @click="showDeleteDialog = true">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Textarea
        :model-value="currentStep.description || ''"
        placeholder="Step description (optional)"
        class="mt-3 resize-none"
        rows="2"
        @update:model-value="
          (value) => updateStepDescription(selectedStepIndex!, String(value))
        "
      />
    </div>

    <div v-if="isTemplateStep" class="flex-1 overflow-y-auto min-h-0">
      <TemplateStepEditor
        v-if="currentStep.template"
        :step="currentStep"
        :template="currentStep.template"
        :config="currentStep.config || {}"
        @update-config="
          (config) =>
            updateStepTemplate(
              selectedStepIndex!,
              currentStep?.template,
              config,
            )
        "
      />
    </div>

    <div v-else class="flex-1 flex flex-col overflow-hidden min-h-0">
      <div class="border-b bg-muted/20 p-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Button variant="ghost" size="sm" @click="showFields = !showFields">
              <component :is="showFields ? EyeOff : Eye" class="w-4 h-4 mr-2" />
              {{ showFields ? "Hide" : "Show" }} Fields
            </Button>
            <span class="text-sm text-muted-foreground">
              ({{ fieldCount }})
            </span>
          </div>

          <Select @update:model-value="handleAddField">
            <SelectTrigger class="w-48">
              <SelectValue placeholder="Add field">
                <div class="flex items-center gap-2">
                  <Plus class="w-4 h-4" />
                  Add Field
                </div>
              </SelectValue>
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

      <div
        v-if="showFields"
        class="flex-1 overflow-y-auto p-4 space-y-3 min-h-0"
      >
        <div v-if="fieldCount === 0" class="text-center py-8">
          <Layers class="mx-auto h-8 w-8 text-muted-foreground/40" />
          <h3 class="mt-2 text-sm font-medium">No fields added</h3>
          <p class="text-sm text-muted-foreground">
            Add a field to start building your step.
          </p>
        </div>

        <Accordion v-else type="single" :collapsible="true" class="space-y-3">
          <draggable
            v-model="currentStep.fields"
            :animation="200"
            handle=".field-drag-handle"
            item-key="id"
            class="space-y-3"
            :component-data="{ class: 'space-y-3' }"
          >
            <template #item="{ element: field, index }">
              <AccordionItem
                :key="`field-${field.id}-${index}`"
                :value="`field-${index}`"
                :class="[
                  'transition-colors !border rounded-lg',
                  selectedFieldIndex === index ? '' : 'hover:bg-muted/20',
                ]"
                @click="handleFieldSelect(index)"
              >
                <AccordionTrigger class="px-4 py-3">
                  <div class="flex items-center gap-3 flex-1">
                    <div
                      class="field-drag-handle cursor-move p-1"
                      aria-label="Drag to reorder field"
                      role="button"
                      tabindex="0"
                      @click.stop
                    >
                      <GripVertical class="w-4 h-4 text-muted-foreground/60" />
                    </div>

                    <div class="flex items-center gap-2 flex-1 min-w-0">
                      <h4 class="font-medium truncate">
                        {{ field.label || field.name }}
                      </h4>
                      <Badge variant="outline" class="text-xs">
                        {{ formsService.getFieldTypeLabel(field.type) }}
                      </Badge>
                      <Badge
                        v-if="field.required"
                        variant="destructive"
                        class="text-xs"
                      >
                        Required
                      </Badge>
                    </div>
                  </div>
                </AccordionTrigger>

                <AccordionContent class="p-0">
                  <div class="border-t">
                    <FieldEditor
                      :field="field"
                      :step-index="selectedStepIndex || 0"
                      :field-index="index"
                    />
                    <div
                      class="px-4 pb-4 flex items-center justify-end gap-2 border-t"
                    >
                      <Button
                        variant="destructive"
                        size="sm"
                        @click.stop="handleRemoveField(index)"
                      >
                        <Trash2 class="w-3 h-3 mr-1" />
                        Delete Field
                      </Button>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </template>
          </draggable>
        </Accordion>
      </div>
    </div>

    <Dialog v-model:open="showStepSettings">
      <DialogContent class="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Step Settings</DialogTitle>
          <DialogDescription>
            Configure step type and template options.
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-6">
          <div>
            <Label class="text-base font-medium">Step Type</Label>
            <div class="grid grid-cols-2 gap-3 mt-2">
              <Card
                :class="[
                  'cursor-pointer transition-colors',
                  isCustomStep ? 'ring-1 ring-primary' : 'hover:bg-muted/50',
                ]"
                @click="updateStepType()"
              >
                <CardContent class="p-4 text-center">
                  <Layers class="w-8 h-8 mx-auto mb-2 text-violet-600" />
                  <h3 class="font-medium">Custom Step</h3>
                  <p class="text-xs text-muted-foreground mt-1">
                    Build with custom fields
                  </p>
                </CardContent>
              </Card>

              <Card
                :class="[
                  'cursor-pointer transition-colors',
                  isTemplateStep ? 'ring-1 ring-primary' : 'hover:bg-muted/50',
                ]"
                @click="showStepSettings = false"
              >
                <CardContent class="p-4 text-center">
                  <Zap class="w-8 h-8 mx-auto mb-2 text-amber-600" />
                  <h3 class="font-medium">Template Step</h3>
                  <p class="text-xs text-muted-foreground mt-1">
                    Use pre-built templates
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div v-if="isTemplateStep" class="space-y-3">
            <Label>Template</Label>
            <div class="grid grid-cols-1 gap-2">
              <Card
                v-for="template in templates"
                :key="template.id"
                :class="[
                  'cursor-pointer transition-colors',
                  currentStep.template === template.id
                    ? 'ring-1 ring-primary'
                    : 'hover:bg-muted/50',
                ]"
                @click="updateStepType(template.id)"
              >
                <CardContent class="p-3">
                  <div class="flex items-center gap-3">
                    <div
                      class="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center"
                    >
                      <Zap class="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                      <h4 class="font-medium">{{ template.name }}</h4>
                      <p class="text-xs text-muted-foreground">
                        {{ template.description }}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="showStepSettings = false">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Delete Confirmation Dialog -->
    <Dialog v-model:open="showDeleteDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Step</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete "{{ currentStep.title }}"? This
            action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" @click="showDeleteDialog = false">
            Cancel
          </Button>
          <Button variant="destructive" @click="handleDeleteStep">
            Delete Step
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
