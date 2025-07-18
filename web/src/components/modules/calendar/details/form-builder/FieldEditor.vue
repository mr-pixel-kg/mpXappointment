<template>
  <div class="bg-gray-50 rounded-lg p-4 border">
    <div class="flex gap-4 items-start">
      <div class="field-drag-handle cursor-grab">
        <GripVertical class="w-5 h-5 text-gray-400" />
      </div>

      <div class="flex-grow grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Field Name
          </Label>
          <Input
            v-model="localField.name"
            placeholder="field_name"
            :disabled="isCommonStep"
            class="font-mono text-sm"
            @blur="emitUpdate"
          />
        </div>

        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Display Label
          </Label>
          <Input
            v-model="localField.label"
            placeholder="Display Label"
            :disabled="isCommonStep"
            @blur="emitUpdate"
          />
        </div>

        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Field Type
          </Label>
          <Select
            v-model="localField.type"
            :disabled="isCommonStep"
            @update:model-value="onTypeChange"
          >
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="type in availableFieldTypes"
                :key="type"
                :value="type as FormFieldType"
              >
                <div class="flex items-center">
                  <component
                    :is="getFieldTypeIcon(type)"
                    class="w-4 h-4 mr-2"
                  />
                  {{ formatFieldTypeLabel(type) }}
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="flex items-start">
        <Button
          v-if="!isCommonStep"
          variant="ghost"
          size="sm"
          class="h-10 w-10 hover:text-red-500"
          @click="$emit('removeField')"
        >
          <Trash2 class="w-4 h-4" />
        </Button>
      </div>
    </div>

    <div class="mt-4 pt-4 border-t border-gray-200">
      <component
        :is="getFieldEditor(localField.type)"
        :field="localField"
        @update="onFieldUpdate"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import {
  Type,
  FileText,
  List,
  Calendar,
  ToggleLeft,
  Trash2,
  Mail,
  Hash,
  Lock,
  CircleDot,
  GripVertical,
} from "lucide-vue-next";

import TextFieldEditor from "./field-editors/TextFieldEditor.vue";
import TextareaFieldEditor from "./field-editors/TextareaFieldEditor.vue";
import SelectFieldEditor from "./field-editors/SelectFieldEditor.vue";
import CheckboxFieldEditor from "./field-editors/CheckboxFieldEditor.vue";
import NumberFieldEditor from "./field-editors/NumberFieldEditor.vue";
import EmailFieldEditor from "./field-editors/EmailFieldEditor.vue";
import PasswordFieldEditor from "./field-editors/PasswordFieldEditor.vue";
import DateFieldEditor from "./field-editors/DateFieldEditor.vue";
import RadioFieldEditor from "./field-editors/RadioFieldEditor.vue";

import {
  CalendarFormField,
  FormFieldType,
} from "@/services/calendar.service.ts";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Props {
  field: CalendarFormField;
  fieldIndex: number;
  isCommonStep: boolean;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "updateField", field: CalendarFormField): void;
  (e: "removeField"): void;
}>();

const localField = ref<CalendarFormField>({
  ...props.field,
  validation: { ...props.field.validation },
  settings: { ...props.field.settings },
});

watch(
  () => props.field,
  (newField) => {
    localField.value = {
      ...newField,
      validation: { ...newField.validation },
      settings: { ...newField.settings },
    };
  },
  { deep: true },
);

const availableFieldTypes = computed(() => [
  "text",
  "email",
  "number",
  "password",
  "textarea",
  "select",
  "radio",
  "checkbox",
  "date",
]);

const fieldTypeIcons: Record<string, any> = {
  text: Type,
  email: Mail,
  number: Hash,
  password: Lock,
  textarea: FileText,
  select: List,
  radio: CircleDot,
  checkbox: ToggleLeft,
  date: Calendar,
};

const fieldTypeLabels: Record<string, string> = {
  text: "Text Input",
  email: "Email Address",
  number: "Number Input",
  password: "Password",
  textarea: "Textarea",
  select: "Dropdown",
  radio: "Radio Buttons",
  checkbox: "Checkbox",
  date: "Date Picker",
};

function getFieldTypeIcon(type: string) {
  return fieldTypeIcons[type] || Type;
}

function formatFieldTypeLabel(type: string) {
  return fieldTypeLabels[type] || type.charAt(0).toUpperCase() + type.slice(1);
}

function getFieldEditor(type: string) {
  const editors: Record<string, any> = {
    text: TextFieldEditor,
    email: EmailFieldEditor,
    number: NumberFieldEditor,
    password: PasswordFieldEditor,
    textarea: TextareaFieldEditor,
    select: SelectFieldEditor,
    radio: RadioFieldEditor,
    checkbox: CheckboxFieldEditor,
    date: DateFieldEditor,
  };

  return editors[type] || TextFieldEditor;
}

function onTypeChange(value: unknown) {
  const newType = value as FormFieldType;
  if (!newType) return;

  localField.value.type = newType;
  localField.value.settings = {};
  localField.value.validation = {};
  emitUpdate();
}

function onFieldUpdate(updates: Partial<CalendarFormField>) {
  if (updates.validation) {
    localField.value.validation = {
      ...localField.value.validation,
      ...updates.validation,
    };
  }
  if (updates.settings) {
    localField.value.settings = {
      ...localField.value.settings,
      ...updates.settings,
    };
  }
  emitUpdate();
}

function emitUpdate() {
  emit("updateField", { ...localField.value });
}
</script>
