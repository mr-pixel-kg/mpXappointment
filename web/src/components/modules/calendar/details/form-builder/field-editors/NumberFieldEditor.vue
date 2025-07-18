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

      <div class="grid grid-cols-3 gap-3">
        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Step
          </Label>
          <Input
            v-model.number="settings.step"
            type="number"
            placeholder="1"
            @blur="emitUpdate"
          />
        </div>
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
            Min Value
          </Label>
          <Input
            v-model.number="validation.minLength"
            type="number"
            placeholder="Min"
            @blur="emitUpdate"
          />
        </div>

        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Max Value
          </Label>
          <Input
            v-model.number="validation.maxLength"
            type="number"
            placeholder="Max"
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
import type { NumberField } from "@/components/modules/calendar/details/form-builder/field-editors/field.types.ts";
import CollapsibleSettingsValidation from "@/components/modules/calendar/details/form-builder/field-editors/components/CollapsibleSettingsValidation.vue";

interface Props {
  field: NumberField;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "update", updates: Partial<NumberField>): void;
}>();

const settings = reactive<NumberField["settings"]>({
  placeholder: props.field.settings.placeholder,
  step: props.field.settings.step,
});

const validation = reactive<NumberField["validation"]>({
  required: props.field.validation.required,
  minLength: props.field.validation.minLength,
  maxLength: props.field.validation.maxLength,
});

watch(
  () => props.field,
  (field) => {
    settings.placeholder = field.settings.placeholder;
    settings.step = field.settings.step;

    validation.required = field.validation.required;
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
