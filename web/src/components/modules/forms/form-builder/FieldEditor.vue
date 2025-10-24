<script setup lang="ts">
import { computed } from "vue";

import { useFormBuilderStore } from "@/stores/form-builder.store";
import {
  FieldType,
  FormField,
  FieldOptions,
  FieldConditions,
} from "@/services/forms.service";
import formsService from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import ConditionBuilder from "./conditions/ConditionBuilder.vue";
import { storeToRefs } from "pinia";

interface Props {
  field: FormField;
  stepIndex: number;
  fieldIndex: number;
}

const props = defineProps<Props>();

const formBuilderStore = useFormBuilderStore();
const { updateField } = formBuilderStore;
const { form } = storeToRefs(formBuilderStore);

const fieldTypeOptions = computed(() => {
  return Object.values(FieldType).map((type) => ({
    value: type,
    label: formsService.getFieldTypeLabel(type),
  }));
});

const requiresOptions = computed(() => {
  return [FieldType.SELECT, FieldType.RADIO].includes(props.field.type);
});

const normalizedOptions = computed((): FieldOptions[] => {
  if (!props.field.options) return [];
  return props.field.options.map((opt) =>
    typeof opt === "string" ? { label: opt, value: opt } : opt,
  );
});

const isBooleanField = computed(() => {
  return [FieldType.SWITCH, FieldType.CHECKBOX].includes(props.field.type);
});

function updateFieldProperty<K extends keyof FormField>(
  key: K,
  value: FormField[K],
) {
  updateField(props.stepIndex, props.fieldIndex, { [key]: value });
}

function addOption() {
  const currentOptions = [...normalizedOptions.value];
  const newOption: FieldOptions = {
    label: `Option ${currentOptions.length + 1}`,
    value: `option_${currentOptions.length + 1}`,
  };
  currentOptions.push(newOption);
  updateFieldProperty("options", currentOptions);
}

function updateOption(index: number, key: "label" | "value", value: string) {
  const currentOptions = [...normalizedOptions.value];
  if (currentOptions[index]) {
    if (key === "label") {
      currentOptions[index] = { ...currentOptions[index], label: value };
    } else {
      currentOptions[index] = { ...currentOptions[index], value };
    }
    updateFieldProperty("options", currentOptions);
  }
}

function removeOption(index: number) {
  const currentOptions = [...normalizedOptions.value];
  currentOptions.splice(index, 1);
  updateFieldProperty("options", currentOptions);
}

function getDefaultValuePlaceholder(type: FieldType): string {
  const placeholders: Record<FieldType, string> = {
    [FieldType.TEXT]: "Enter default text",
    [FieldType.TEXTAREA]: "Enter default text",
    [FieldType.NUMBER]: "Enter default number",
    [FieldType.EMAIL]: "Enter default email",
    [FieldType.PASSWORD]: "Enter default password",
    [FieldType.DATE]: "YYYY-MM-DD",
    [FieldType.TIME]: "HH:MM",
    [FieldType.DATETIME]: "YYYY-MM-DDTHH:MM",
    [FieldType.SELECT]: "Enter default option value",
    [FieldType.RADIO]: "Enter default option value",
    [FieldType.CHECKBOX]: "Set Default Value",
    [FieldType.SWITCH]: "Default checked state",
  };
  return placeholders[type] || "Enter default value";
}

function getInputType(type: FieldType): string {
  const typeMapping: Record<FieldType, string> = {
    [FieldType.TEXT]: "text",
    [FieldType.TEXTAREA]: "text",
    [FieldType.NUMBER]: "number",
    [FieldType.EMAIL]: "email",
    [FieldType.PASSWORD]: "password",
    [FieldType.DATE]: "date",
    [FieldType.TIME]: "time",
    [FieldType.DATETIME]: "datetime-local",
    [FieldType.SELECT]: "text",
    [FieldType.RADIO]: "text",
    [FieldType.CHECKBOX]: "text",
    [FieldType.SWITCH]: "text",
  };
  return typeMapping[type] || "text";
}

function handleFieldTypeChange(newType: any) {
  updateFieldProperty("type", newType as FieldType);
}

function handleDefaultValueChange(value: string | number) {
  updateFieldProperty("defaultValue", String(value) || undefined);
}

function handleBooleanDefaultChange(value: boolean | string | number) {
  updateFieldProperty("defaultValue", Boolean(value));
}

function handleConditionsUpdate(conditions: FieldConditions) {
  updateFieldProperty("conditions", conditions);
}

// Get current step for context
const currentStep = computed(() => {
  if (!form.value) return undefined;
  return form.value.steps[props.stepIndex];
});

// Get all available steps for condition builder
const availableSteps = computed(() => {
  if (!form.value) return [];
  return form.value.steps;
});
</script>

<template>
  <div class="h-full overflow-y-auto">
    <div class="p-6 space-y-6">
      <div class="flex items-center gap-2 pb-4 border-b">
        <Badge variant="outline">Field Editor</Badge>
        <Badge variant="secondary">{{
          formsService.getFieldTypeLabel(field.type)
        }}</Badge>
      </div>
      <div class="space-y-4">
        <h3 class="text-base font-medium">Basic Properties</h3>

        <div class="grid grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="field-name">Field Name</Label>
            <Input
              id="field-name"
              :model-value="field.name"
              placeholder="fieldName"
              @update:model-value="
                (value) => updateFieldProperty('name', String(value))
              "
            />
            <p class="text-xs text-muted-foreground">
              Used as the form data key (no spaces)
            </p>
          </div>

          <div class="space-y-2">
            <Label for="field-label">Display Label</Label>
            <Input
              id="field-label"
              :model-value="field.label"
              placeholder="Field Label"
              @update:model-value="
                (value) => updateFieldProperty('label', String(value))
              "
            />
          </div>
        </div>

        <div class="space-y-2">
          <Label for="field-type">Field Type</Label>
          <Select
            :model-value="field.type"
            @update:model-value="handleFieldTypeChange"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="option in fieldTypeOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div v-if="requiresOptions" class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-medium">Options</h3>
          <Button size="sm" @click="addOption"> Add Option </Button>
        </div>

        <div class="space-y-3">
          <div
            v-for="(option, index) in normalizedOptions"
            :key="index"
            class="flex items-center gap-3 p-3 border rounded-lg"
          >
            <div class="flex-1 grid grid-cols-2 gap-3">
              <Input
                :model-value="option.label"
                placeholder="Option Label"
                @update:model-value="
                  (value) => updateOption(index, 'label', String(value))
                "
              />
              <Input
                :model-value="String(option.value)"
                placeholder="option_value"
                @update:model-value="
                  (value) => updateOption(index, 'value', String(value))
                "
              />
            </div>
            <Button variant="outline" size="sm" @click="removeOption(index)">
              Remove
            </Button>
          </div>

          <div
            v-if="!normalizedOptions.length"
            class="text-center py-4 text-muted-foreground"
          >
            No options added. Click "Add Option" to create choices.
          </div>
        </div>
      </div>

      <div class="space-y-4">
        <h3 class="text-base font-medium">Validation</h3>

        <div class="flex items-center justify-between">
          <div>
            <Label>Required Field</Label>
            <p class="text-sm text-muted-foreground">
              User must fill this field to continue
            </p>
          </div>
          <Switch
            :model-value="field.required || false"
            @update:model-value="
              (value) => updateFieldProperty('required', Boolean(value))
            "
          />
        </div>
      </div>

      <!-- Default Value -->
      <div class="space-y-4">
        <h3 class="text-base font-medium">Default Value</h3>

        <div v-if="isBooleanField" class="flex items-center justify-between">
          <Label>Default Checked</Label>
          <Switch
            :model-value="field.defaultValue || false"
            @update:model-value="handleBooleanDefaultChange"
          />
        </div>

        <div v-else class="space-y-2">
          <Label for="default-value">Default Value</Label>
          <Input
            id="default-value"
            :type="getInputType(field.type)"
            :model-value="field.defaultValue || ''"
            :placeholder="getDefaultValuePlaceholder(field.type)"
            @update:model-value="handleDefaultValueChange"
          />
        </div>
      </div>

      <!-- Conditional Logic -->
      <ConditionBuilder
        :conditions="field.conditions"
        :available-steps="availableSteps"
        :current-step-id="currentStep?.id"
        @update="handleConditionsUpdate"
      />
    </div>
  </div>
</template>
