<template>
  <div class="bg-gray-50 rounded-lg p-4 border">
    <div class="flex gap-4 items-start">
      <div class="field-drag-handle cursor-grab">
        <GripVertical class="w-5 h-5 text-gray-400" />
      </div>

      <div class="flex-grow space-y-3">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label class="text-sm font-medium text-gray-700 mb-1"
              >Field Name</Label
            >
            <Input
              :model-value="field.name"
              placeholder="field_name"
              :disabled="isReadonly('name')"
              class="font-mono text-sm"
              @update:model-value="updateFieldProp('name', $event)"
            />
          </div>

          <div>
            <Label class="text-sm font-medium text-gray-700 mb-1">Label</Label>
            <Input
              :model-value="field.label"
              placeholder="Display Label"
              :disabled="isReadonly('label')"
              @update:model-value="updateFieldProp('label', $event)"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label class="text-sm font-medium text-gray-700 mb-1"
              >Field Type</Label
            >
            <Select
              :model-value="field.type"
              :disabled="isReadonly('type')"
              @update:model-value="updateFieldType"
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Text</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="number">Number</SelectItem>
                <SelectItem value="password">Password</SelectItem>
                <SelectItem value="textarea">Textarea</SelectItem>
                <SelectItem value="select">Select</SelectItem>
                <SelectItem value="radio">Radio</SelectItem>
                <SelectItem value="checkbox">Checkbox</SelectItem>
                <SelectItem value="date">Date</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label class="text-sm font-medium text-gray-700 mb-1"
              >Required</Label
            >
            <div class="flex items-center space-x-2 pt-2">
              <Checkbox
                :checked="field.validation?.required || false"
                :disabled="isReadonly('validation.required')"
                @update:model-value="updateValidation('required', $event)"
              />
              <span class="text-sm text-gray-600">This field is required</span>
            </div>
          </div>
        </div>

        <div>
          <Label class="text-sm font-medium text-gray-700 mb-1"
            >Description (Optional)</Label
          >
          <Input
            :model-value="field.description"
            placeholder="Help text for this field"
            :disabled="isReadonly('description')"
            @update:model-value="updateFieldProp('description', $event)"
          />
        </div>

        <div v-if="showSettings" class="space-y-3">
          <div v-if="['text', 'email', 'password'].includes(field.type)">
            <Label class="text-sm font-medium text-gray-700 mb-1"
              >Placeholder</Label
            >
            <Input
              :model-value="field.settings?.placeholder"
              placeholder="Enter placeholder text"
              :disabled="isReadonly('settings.placeholder')"
              @update:model-value="updateSettings('placeholder', $event)"
            />
          </div>

          <div
            v-if="['select', 'radio'].includes(field.type)"
            class="space-y-2"
          >
            <Label class="text-sm font-medium text-gray-700 mb-1"
              >Options</Label
            >

            <div v-if="fieldOptions.length > 0" class="space-y-2">
              <div
                v-for="(option, optionIndex) in fieldOptions"
                :key="optionIndex"
                class="flex gap-2 items-center"
              >
                <Input
                  :model-value="option.label"
                  placeholder="Option label"
                  :disabled="isReadonly('settings.options')"
                  class="flex-grow"
                  @update:model-value="
                    updateOption(optionIndex, 'label', $event)
                  "
                />
                <Input
                  :model-value="option.value"
                  placeholder="Value"
                  :disabled="isReadonly('settings.options')"
                  class="w-24"
                  @update:model-value="
                    updateOption(optionIndex, 'value', $event)
                  "
                />
                <Button
                  v-if="!isReadonly('settings.options')"
                  variant="ghost"
                  size="sm"
                  @click="removeOption(optionIndex)"
                >
                  <X class="w-4 h-4" />
                </Button>
              </div>
            </div>

            <Button
              v-if="!isReadonly('settings.options')"
              variant="outline"
              size="sm"
              @click="addOption"
            >
              <Plus class="w-4 h-4 mr-2" />
              Add Option
            </Button>
          </div>

          <div v-if="field.type === 'number'" class="grid grid-cols-2 gap-4">
            <div>
              <Label class="text-sm font-medium text-gray-700 mb-1"
                >Min Value</Label
              >
              <Input
                :model-value="field.validation?.min"
                type="number"
                placeholder="Minimum"
                :disabled="isReadonly('validation.min')"
                @update:model-value="updateValidation('min', Number($event))"
              />
            </div>
            <div>
              <Label class="text-sm font-medium text-gray-700 mb-1"
                >Max Value</Label
              >
              <Input
                :model-value="field.validation?.max"
                type="number"
                placeholder="Maximum"
                :disabled="isReadonly('validation.max')"
                @update:model-value="updateValidation('max', Number($event))"
              />
            </div>
          </div>
        </div>
      </div>

      <Button
        v-if="!isReadonly()"
        variant="ghost"
        size="sm"
        @click="removeField(stepIndex, fieldIndex)"
      >
        <Trash2 class="w-4 h-4" />
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { GripVertical, Trash2, Plus, X } from "lucide-vue-next";

import {
  isFieldPropertyReadonly,
  isFieldReadonly,
} from "./readonly-definitions";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFormStore } from "@/stores/form-builder.store.ts";
import { FormFieldType } from "@/services/calendar.service";

interface FieldOption {
  label: string;
  value: string | number;
}

const props = defineProps<{
  stepIndex: number;
  fieldIndex: number;
}>();

const formStore = useFormStore();
const { steps } = storeToRefs(formStore);
const { removeField, updateField } = formStore;

const field = computed(
  () => steps.value[props.stepIndex].fields[props.fieldIndex],
);

const showSettings = computed(() =>
  ["text", "email", "password", "select", "radio", "number"].includes(
    field.value.type,
  ),
);
const fieldOptions = computed(() => field.value.settings?.options || []);

function isReadonly(path?: string): boolean {
  const stepName = steps.value[props.stepIndex].stepName;
  const fieldName = field.value.name;

  if (!path) {
    return isFieldReadonly(stepName, fieldName);
  }

  return isFieldPropertyReadonly(stepName, fieldName, path);
}

function updateFieldProp(key: string, value: any) {
  const processedValue =
    value === "" && !["name", "label"].includes(key) ? null : value;
  const updatedField = { ...field.value, [key]: processedValue };
  updateField(props.stepIndex, props.fieldIndex, updatedField);
}

function updateFieldType(type: any) {
  const updatedField = {
    ...field.value,
    type: type as FormFieldType,
    settings: {},
    validation: {},
  };
  updateField(props.stepIndex, props.fieldIndex, updatedField);
}

function updateSettings(key: string, value: any) {
  const processedValue = value === "" ? null : value;
  const updatedField = {
    ...field.value,
    settings: { ...field.value.settings, [key]: processedValue },
  };
  updateField(props.stepIndex, props.fieldIndex, updatedField);
}

function updateValidation(key: string, value: any) {
  const updatedField = {
    ...field.value,
    validation: { ...field.value.validation, [key]: value },
  };
  updateField(props.stepIndex, props.fieldIndex, updatedField);
}

function addOption() {
  const newOption: FieldOption = { label: "", value: "" };
  const currentOptions = [...fieldOptions.value];
  currentOptions.push(newOption);
  updateSettings("options", currentOptions);
}

function removeOption(index: number) {
  const currentOptions = [...fieldOptions.value];
  currentOptions.splice(index, 1);
  updateSettings("options", currentOptions);
}

function updateOption(optionIndex: number, key: keyof FieldOption, value: any) {
  const parsedValue =
    value !== null && typeof value === "string" && !isNaN(Number(value))
      ? Number(value)
      : value;

  console.log(value, parsedValue);

  const currentOptions = [...fieldOptions.value];
  currentOptions[optionIndex] = {
    ...currentOptions[optionIndex],
    [key]: parsedValue,
  };
  updateSettings("options", currentOptions);
}
</script>
