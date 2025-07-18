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
    </template>
    <template #validation>
      <div class="flex items-center justify-between">
        <Label class="text-sm font-medium text-gray-700">Required</Label>
        <Switch
          v-model="validation.required"
          @update:model-value="emitUpdate"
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
import type { DateField } from "@/components/modules/calendar/details/form-builder/field-editors/field.types.ts";
import CollapsibleSettingsValidation from "@/components/modules/calendar/details/form-builder/field-editors/components/CollapsibleSettingsValidation.vue";

interface Props {
  field: DateField;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "update", updates: Partial<DateField>): void;
}>();

const settings = reactive<DateField["settings"]>({
  placeholder: props.field.settings.placeholder,
});

const validation = reactive<DateField["validation"]>({
  required: props.field.validation.required,
  minDate: props.field.validation.minDate,
  maxDate: props.field.validation.maxDate,
});

watch(
  () => props.field,
  (field) => {
    settings.placeholder = field.settings.placeholder;
    validation.required = field.validation.required;
    validation.minDate = field.validation.minDate;
    validation.maxDate = field.validation.maxDate;
  },
);

function emitUpdate() {
  emit("update", {
    settings: { ...settings },
    validation: { ...validation },
  });
}
</script>
