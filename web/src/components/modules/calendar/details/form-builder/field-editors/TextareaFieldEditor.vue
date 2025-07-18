<template>
  <CollapsibleSettingsValidation>
    <template #settings>
      <div>
        <Label class="block text-sm font-medium text-gray-700 mb-1">
          Placeholder
        </Label>
        <Input
          v-model="settings.placeholder"
          placeholder="Enter placeholder text"
          @blur="emitUpdate"
        />
      </div>

      <div>
        <Label class="block text-sm font-medium text-gray-700 mb-1">
          Rows
        </Label>
        <Input
          v-model.number="settings.rows"
          type="number"
          min="1"
          max="20"
          placeholder="3"
          @blur="emitUpdate"
        />
      </div>
    </template>
    <template #validation>
      <div class="flex items-center justify-between">
        <Label class="text-sm font-medium text-gray-700">Required</Label>
        <Switch
          v-model="validation.required"
          @update:model-value="emitUpdate"
        />
      </div>

      <div>
        <Label class="block text-sm font-medium text-gray-700 mb-1">
          Regex Pattern
        </Label>
        <Input
          v-model="validation.pattern"
          placeholder="e.g. ^[a-zA-Z0-9]+$"
          @blur="emitUpdate"
        />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Min Length
          </Label>
          <Input
            v-model.number="validation.minLength"
            type="number"
            min="0"
            placeholder="0"
            @blur="emitUpdate"
          />
        </div>

        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Max Length
          </Label>
          <Input
            v-model.number="validation.maxLength"
            type="number"
            min="0"
            placeholder="∞"
            @blur="emitUpdate"
          />
        </div>
      </div>
    </template>
  </CollapsibleSettingsValidation>
</template>

<script setup lang="ts">
import { reactive, watch } from "vue";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { CalendarFormField } from "@/services/calendar.service.ts";
import CollapsibleSettingsValidation from "@/components/modules/calendar/details/form-builder/field-editors/components/CollapsibleSettingsValidation.vue";

interface Props {
  field: CalendarFormField;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "update", updates: Partial<CalendarFormField>): void;
}>();

const settings = reactive({
  placeholder: props.field.settings.placeholder || "",
  rows: props.field.settings.rows || 3,
});

const validation = reactive({
  required: props.field.validation.required || false,
  pattern: props.field.validation.pattern || "",
  minLength: props.field.validation.minLength || null,
  maxLength: props.field.validation.maxLength || null,
});

watch(
  () => props.field,
  (newField) => {
    settings.placeholder = newField.settings.placeholder || "";
    settings.rows = newField.settings.rows || 3;
    validation.required = newField.validation.required || false;
    validation.pattern = newField.validation.pattern || "";
    validation.minLength = newField.validation.minLength || null;
    validation.maxLength = newField.validation.maxLength || null;
  },
  { deep: true },
);

function emitUpdate() {
  emit("update", {
    settings: {
      placeholder: settings.placeholder || null,
      rows: settings.rows,
    },
    validation: {
      required: validation.required,
      pattern: validation.pattern || null,
      minLength: validation.minLength,
      maxLength: validation.maxLength,
    },
  });
}
</script>
