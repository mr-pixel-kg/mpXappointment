<template>
  <CollapsibleSettingsValidation>
    <template #settings>
      <div class="space-y-3">
        <div>
          <Label class="block text-sm font-medium text-gray-700 mb-1">
            Options
          </Label>
          <div class="space-y-2">
            <div
              v-for="(option, index) in settings.options"
              :key="index"
              class="flex items-center space-x-2"
            >
              <Input
                v-model="option.label"
                placeholder="Label"
                class="flex-1"
                @blur="emitUpdate"
              />
              <Input
                v-model="option.value"
                placeholder="Value"
                class="flex-1"
                @blur="emitUpdate"
              />
              <button
                type="button"
                class="text-red-500 hover:text-red-700"
                aria-label="Remove option"
                @click="removeOption(index)"
              >
                &times;
              </button>
            </div>

            <button
              type="button"
              class="text-blue-600 hover:underline text-sm"
              @click="addOption"
            >
              + Add Option
            </button>
          </div>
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
    </template>
  </CollapsibleSettingsValidation>
</template>
<script setup lang="ts">
import { reactive, watch } from "vue";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { RadioField } from "@/components/modules/calendar/details/form-builder/field-editors/field.types.ts";
import CollapsibleSettingsValidation from "@/components/modules/calendar/details/form-builder/field-editors/components/CollapsibleSettingsValidation.vue";

interface Props {
  field: RadioField;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "update", updates: Partial<RadioField>): void;
}>();

const settings = reactive<RadioField["settings"]>({
  options: props.field.settings.options?.length
    ? props.field.settings.options.map((opt) => ({
        label: opt.label,
        value: opt.value,
      }))
    : [{ label: "", value: "" }],
});

const validation = reactive<RadioField["validation"]>({
  required: props.field.validation.required,
});

watch(
  () => props.field,
  (field) => {
    settings.options = field.settings.options?.length
      ? field.settings.options.map((opt) => ({
          label: opt.label,
          value: opt.value,
        }))
      : [{ label: "", value: "" }];

    validation.required = field.validation.required;
  },
);

function addOption() {
  settings.options.push({ label: "", value: "" });
  emitUpdate();
}

function removeOption(index: number) {
  if (settings.options.length > 1) {
    settings.options.splice(index, 1);
    emitUpdate();
  }
}

function emitUpdate() {
  emit("update", {
    settings: {
      options: settings.options,
    },
    validation: { ...validation },
  });
}
</script>
