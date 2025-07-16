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
            @blur="updateField"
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
            @blur="updateField"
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
                v-for="type in fieldTypes"
                :key="type.value"
                :value="type.value"
              >
                <div class="flex items-center">
                  <component :is="type.icon" class="w-4 h-4 mr-2" />
                  {{ type.label }}
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="flex items-start md:col-span-1">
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

    <div
      v-if="currentFieldPropertyEditor"
      class="mt-4 pt-4 border-t border-gray-200"
    >
      <component
        :is="currentFieldPropertyEditor"
        :field="localField"
        @update="handleValidationUpdate"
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

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SelectFieldEditor from "@/components/modules/calendar/details/form-builder/property-editors/SelectFieldEditor.vue";
import TextFieldEditor from "@/components/modules/calendar/details/form-builder/property-editors/TextFieldEditor.vue";
import { Label } from "@/components/ui/label";
import {
  CalendarFormField,
  FormFieldType,
} from "@/services/calendar.service.ts";

interface Props {
  field: CalendarFormField;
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
  settings: props.field.settings,
});

watch(
  () => props.field,
  (newField) => {
    localField.value = {
      ...newField,
      validation: { ...newField.validation },
      settings: newField.settings,
    };
  },
  { deep: true },
);

const fieldTypes = [
  { value: "text", label: "Text Input", icon: Type },
  { value: "email", label: "Email Address", icon: Mail },
  { value: "number", label: "Number Input", icon: Hash },
  { value: "password", label: "Password", icon: Lock },
  { value: "textarea", label: "Textarea", icon: FileText },
  { value: "select", label: "Dropdown", icon: List },
  { value: "radio", label: "Radio", icon: CircleDot },
  { value: "checkbox", label: "Checkbox", icon: ToggleLeft },
  { value: "date", label: "Date Picker", icon: Calendar },
] as const;

const fieldPropertyEditors: Record<string, any> = {
  text: TextFieldEditor,
  email: TextFieldEditor,
  password: TextFieldEditor,
  number: TextFieldEditor,
  textarea: TextFieldEditor,
  select: SelectFieldEditor,
  radio: SelectFieldEditor,
};
const currentFieldPropertyEditor = computed(() => {
  return fieldPropertyEditors[localField.value.type] || null;
});

function updateField() {
  emit("updateField", localField.value);
}

function handleValidationUpdate(updated: Partial<CalendarFormField>) {
  if (updated.validation) {
    localField.value.validation = updated.validation;
  }

  if (updated.settings) {
    localField.value.settings = updated.settings;
  }

  updateField();
}

function onTypeChange(value: unknown) {
  const val = String(value);
  if (!val) return;

  localField.value.type = val as FormFieldType;
  localField.value.validation = {};
  localField.value.settings = {};

  updateField();
}
</script>
