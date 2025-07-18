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
import type { EmailField } from "@/components/modules/calendar/details/form-builder/field-editors/field.types.ts";
import CollapsibleSettingsValidation from "@/components/modules/calendar/details/form-builder/field-editors/components/CollapsibleSettingsValidation.vue";

interface Props {
  field: EmailField;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "update", updates: Partial<EmailField>): void;
}>();

const settings = reactive<EmailField["settings"]>({
  placeholder: props.field.settings.placeholder,
});

const validation = reactive<EmailField["validation"]>({
  required: props.field.validation.required,
  pattern: props.field.validation.pattern,
});

watch(
  () => props.field,
  (field) => {
    settings.placeholder = field.settings.placeholder;
    validation.required = field.validation.required;
    validation.pattern = field.validation.pattern;
  },
);

function emitUpdate() {
  console.log(settings.placeholder);
  emit("update", {
    settings: { ...settings },
    validation: { ...validation },
  });
}
</script>
