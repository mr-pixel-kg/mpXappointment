<template>
  <CollapsibleSettingsValidation>
    <template #settings>
      <div>
        <Label class="block text-sm font-medium text-gray-700 mb-1">
          Placeholder
        </Label>
        <Input
          v-model="settings.placeholder"
          placeholder="Enter placeholder"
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

      <div class="grid grid-cols-2 gap-3">
        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Min Length
          </Label>
          <Input
            v-model.number="validation.minLength"
            type="number"
            placeholder="e.g. 8"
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
            placeholder="e.g. 64"
            @blur="emitUpdate"
          />
        </div>
      </div>

      <div>
        <Label class="block text-sm font-medium text-gray-700 mb-1">
          Pattern
        </Label>
        <Input
          v-model="validation.pattern"
          placeholder="Regex pattern (optional)"
          @blur="emitUpdate"
        />
      </div>
    </template>
  </CollapsibleSettingsValidation>
</template>
<script setup lang="ts">
import { reactive, watch } from "vue";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { PasswordField } from "@/components/modules/calendar/details/form-builder/field-editors/field.types.ts";
import CollapsibleSettingsValidation from "@/components/modules/calendar/details/form-builder/field-editors/components/CollapsibleSettingsValidation.vue";

interface Props {
  field: PasswordField;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "update", updates: Partial<PasswordField>): void;
}>();

const settings = reactive<PasswordField["settings"]>({
  placeholder: props.field.settings.placeholder,
});

const validation = reactive<PasswordField["validation"]>({
  required: props.field.validation.required,
  pattern: props.field.validation.pattern,
  minLength: props.field.validation.minLength,
  maxLength: props.field.validation.maxLength,
});

watch(
  () => props.field,
  (field) => {
    settings.placeholder = field.settings.placeholder;
    validation.required = field.validation.required;
    validation.pattern = field.validation.pattern;
    validation.minLength = field.validation.minLength;
    validation.maxLength = field.validation.maxLength;
  },
);

function emitUpdate() {
  emit("update", {
    settings: { ...settings },
    validation: { ...validation },
  });
}
</script>
