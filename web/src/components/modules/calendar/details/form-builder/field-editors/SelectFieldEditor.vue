<template>
  <CollapsibleSettingsValidation>
    <template #settings>
      <div>
        <Label class="block text-sm font-medium text-gray-700 mb-1">
          Placeholder
        </Label>
        <Input
          v-model="settings.placeholder"
          placeholder="Select an option..."
          @blur="emitUpdate"
        />
      </div>

      <div>
        <Label class="block text-sm font-medium text-gray-700 mb-1">
          Options
        </Label>
        <div class="space-y-2">
          <div
            v-for="(option, index) in settings.options"
            :key="index"
            class="flex gap-2 items-center"
          >
            <Input
              v-model="option.label"
              placeholder="Option label"
              class="flex-1"
              @blur="emitUpdate"
            />
            <Input
              v-model="option.value"
              placeholder="Option value"
              class="flex-1"
              @blur="emitUpdate"
            />
            <Button
              variant="ghost"
              size="sm"
              class="h-10 w-10 hover:text-red-500"
              @click="removeOption(index)"
            >
              <Trash2 class="w-4 h-4" />
            </Button>
          </div>
          <Button variant="outline" size="sm" class="w-full" @click="addOption">
            <Plus class="w-4 h-4 mr-2" />
            Add Option
          </Button>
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
import { Plus, Trash2 } from "lucide-vue-next";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
  options: props.field.settings.options || [],
});

const validation = reactive({
  required: props.field.validation.required || false,
});

watch(
  () => props.field,
  (newField) => {
    settings.placeholder = newField.settings.placeholder || "";
    settings.options = newField.settings.options || [];
    validation.required = newField.validation.required || false;
  },
  { deep: true },
);

function addOption() {
  settings.options.push({ label: "", value: "" });
  emitUpdate();
}

function removeOption(index: number) {
  settings.options.splice(index, 1);
  emitUpdate();
}

function emitUpdate() {
  emit("update", {
    settings: {
      placeholder: settings.placeholder || null,
      options: settings.options,
    },
    validation: {
      required: validation.required,
    },
  });
}
</script>
