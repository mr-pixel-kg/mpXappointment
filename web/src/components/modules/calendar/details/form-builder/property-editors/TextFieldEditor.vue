<template>
  <div class="space-y-6">
    <Collapsible v-slot="{ open }">
      <CollapsibleTrigger as-child>
        <Button
          :aria-expanded="open"
          class="flex w-full items-center justify-between rounded-md px-4 py-2 text-sm"
          type="button"
          :variant="open ? 'default' : 'secondary'"
        >
          Validation
          <ChevronsUpDown class="h-4 w-4" />
        </Button>
      </CollapsibleTrigger>

      <CollapsibleContent class="mt-4 space-y-4 px-4">
        <div class="flex items-center justify-between">
          <Label for="required">Required</Label>
          <Switch id="required" v-model="localValidation.required" />
        </div>

        <div>
          <Label class="mb-1" for="pattern">Regex Pattern</Label>
          <Input
            id="pattern"
            v-model="localValidation.pattern"
            placeholder="e.g. ^[a-zA-Z0-9]+$"
            spellcheck="false"
          />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <Label class="mb-1" for="minLength">Min Length</Label>
            <Input
              id="minLength"
              v-model.number="localValidation.minLength"
              type="number"
              min="0"
              placeholder="0"
            />
          </div>

          <div>
            <Label class="mb-1" for="maxLength">Max Length</Label>
            <Input
              id="maxLength"
              v-model.number="localValidation.maxLength"
              type="number"
              min="0"
              placeholder="∞"
            />
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>

    <Collapsible v-slot="{ open }">
      <CollapsibleTrigger as-child>
        <Button
          :aria-expanded="open"
          class="flex w-full items-center justify-between rounded-md px-4 py-2 text-sm"
          type="button"
          :variant="open ? 'default' : 'secondary'"
        >
          Settings
          <ChevronsUpDown class="h-4 w-4" />
        </Button>
      </CollapsibleTrigger>

      <CollapsibleContent class="mt-4 space-y-4 px-4">
        <div>
          <Label class="mb-1" for="placeholder">Placeholder</Label>
          <Input
            id="placeholder"
            v-model="localSettings.placeholder"
            placeholder="Enter placeholder text"
          />
        </div>
      </CollapsibleContent>
    </Collapsible>
  </div>
</template>

<script setup lang="ts">
import { ChevronsUpDown } from "lucide-vue-next";
import { reactive, watch } from "vue";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";

const props = defineProps<{
  field: {
    validation: {
      required?: boolean;
      pattern?: string;
      minLength?: number | string;
      maxLength?: number | string;
    };
    placeholder?: string;
  };
}>();

const emit = defineEmits<{
  (e: "update", updatedField: typeof props.field): void;
}>();

function toNumberOrUndefined(val: unknown): number | undefined {
  if (val === "" || val === null || val === undefined) return undefined;
  const n = Number(val);
  return Number.isNaN(n) ? undefined : n;
}

const localValidation = reactive({
  required: props.field.validation.required ?? false,
  pattern: props.field.validation.pattern ?? "",
  minLength: toNumberOrUndefined(props.field.validation.minLength),
  maxLength: toNumberOrUndefined(props.field.validation.maxLength),
});

const localSettings = reactive({
  placeholder: props.field.placeholder ?? "",
});

watch(
  [
    () => localValidation.required,
    () => localValidation.pattern,
    () => localValidation.minLength,
    () => localValidation.maxLength,
    () => localSettings.placeholder,
  ],
  () => {
    emit("update", {
      ...props.field,
      validation: {
        required: localValidation.required,
        pattern: localValidation.pattern || undefined,
        minLength: localValidation.minLength,
        maxLength: localValidation.maxLength,
      },
      placeholder: localSettings.placeholder || undefined,
    });
  },
  { deep: true },
);
</script>
