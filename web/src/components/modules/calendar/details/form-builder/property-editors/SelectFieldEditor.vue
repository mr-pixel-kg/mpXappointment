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

        <div>
          <div class="flex items-center justify-between mb-2">
            <Label class="text-sm font-semibold text-gray-700">Options</Label>
            <Button size="sm" variant="ghost" @click="addOption"
              >+ Add Option</Button
            >
          </div>

          <div
            v-if="localSettings.options.length === 0"
            class="text-gray-500 text-center py-4"
          >
            No options added yet
          </div>

          <div
            v-for="(option, i) in localSettings.options"
            :key="i"
            class="flex gap-2 items-center mb-1"
          >
            <Input v-model="option.label" placeholder="Label" class="flex-1" />
            <Input v-model="option.value" placeholder="Value" class="flex-1" />
            <Button
              size="sm"
              variant="ghost"
              class="text-red-600"
              aria-label="Remove option"
              @click="removeOption(i)"
            >
              <X />
            </Button>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  </div>
</template>
<script setup lang="ts">
import { reactive, watch } from "vue";
import { ChevronsUpDown, X } from "lucide-vue-next";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { CalendarFormField } from "@/services/calendar.service.ts";

const props = defineProps<{
  field: CalendarFormField;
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
  placeholder: props.field.settings?.placeholder ?? "",
  options: Array.isArray(props.field.settings?.options)
    ? props.field.settings.options.map((o) => ({
        label: o.label ?? "",
        value: o.value ?? "",
      }))
    : [],
});

function addOption() {
  localSettings.options.push({ label: "", value: "" });
}

function removeOption(index: number) {
  localSettings.options.splice(index, 1);
}

function emitUpdate() {
  emit("update", {
    ...props.field,
    validation: {
      required: localValidation.required,
      pattern: localValidation.pattern || undefined,
      minLength: localValidation.minLength,
      maxLength: localValidation.maxLength,
    },
    settings: localSettings,
  });
}

watch(
  [
    () => localValidation.required,
    () => localValidation.pattern,
    () => localValidation.minLength,
    () => localValidation.maxLength,
    () => localSettings.placeholder,
    () => localSettings.options,
  ],
  emitUpdate,
  { deep: true },
);
</script>
