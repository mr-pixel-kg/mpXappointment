<template>
  <CollapsibleSettingsValidation>
    <template #settings>
      <div class="flex items-center justify-between">
        <Label class="text-sm font-medium text-gray-700">Default Checked</Label>
        <Switch
          v-model="settings.defaultChecked"
          @update:model-value="emitUpdate"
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

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CheckboxField } from "@/components/modules/calendar/details/form-builder/field-editors/field.types.ts";
import CollapsibleSettingsValidation from "@/components/modules/calendar/details/form-builder/field-editors/components/CollapsibleSettingsValidation.vue";

interface Props {
  field: CheckboxField;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "update", updates: Partial<CheckboxField>): void;
}>();

const settings = reactive<CheckboxField["settings"]>({
  defaultChecked: props.field.settings.defaultChecked,
});

const validation = reactive<CheckboxField["validation"]>({
  required: props.field.validation.required,
});

watch(
  () => props.field,
  (field) => {
    settings.defaultChecked = field.settings.defaultChecked;
    validation.required = field.validation.required;
  },
);

function emitUpdate() {
  emit("update", {
    settings: { ...settings },
    validation: { ...validation },
  });
}
</script>
