<template>
  <div class="space-y-2">
    <div v-if="['text', 'email', 'url'].includes(field.type)">
      <Label :for="fieldId" class="flex items-center gap-1">
        {{ field.label }}
        <span v-if="field.required" class="text-red-500">*</span>
        <InfoIcon
          v-if="field.description"
          class="h-3 w-3 text-muted-foreground ml-1"
          :title="field.description"
        />
      </Label>
      <Input
        :id="fieldId"
        :model-value="modelValue"
        :type="
          field.type === 'email'
            ? 'email'
            : field.type === 'url'
              ? 'url'
              : 'text'
        "
        :placeholder="field.placeholder || getFieldPlaceholder(field)"
        :required="field.required"
        :readonly="readonly"
        :disabled="readonly"
        :class="getFieldClasses()"
        @update:model-value="handleInputChange"
        @blur="validateField"
      />
      <p
        v-if="inheritedValue !== undefined && !readonly"
        class="text-xs text-blue-600 dark:text-blue-400"
      >
        Inherited: {{ inheritedValue }}
      </p>
      <p
        v-if="field.description && !isCompact"
        class="text-xs text-muted-foreground"
      >
        {{ field.description }}
      </p>
      <p v-if="validationError" class="text-xs text-red-600">
        {{ validationError }}
      </p>
    </div>

    <div v-else-if="field.type === 'password'">
      <Label :for="fieldId" class="flex items-center gap-1">
        {{ field.label }}
        <span v-if="field.required" class="text-red-500">*</span>
        <InfoIcon
          v-if="field.description"
          class="h-3 w-3 text-muted-foreground ml-1"
          :title="field.description"
        />
      </Label>
      <div class="relative">
        <Input
          :id="fieldId"
          :model-value="modelValue"
          :type="showPassword ? 'text' : 'password'"
          :placeholder="field.placeholder || 'Enter password'"
          :required="field.required"
          :readonly="readonly"
          :disabled="readonly"
          :class="getFieldClasses()"
          @update:model-value="handleInputChange"
          @blur="validateField"
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          class="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
          @click="showPassword = !showPassword"
        >
          <Eye v-if="!showPassword" class="h-4 w-4" />
          <EyeOff v-else class="h-4 w-4" />
        </Button>
      </div>
      <p
        v-if="field.description && !isCompact"
        class="text-xs text-muted-foreground"
      >
        {{ field.description }}
      </p>
      <p v-if="validationError" class="text-xs text-red-600">
        {{ validationError }}
      </p>
    </div>

    <div v-else-if="field.type === 'number'">
      <Label :for="fieldId" class="flex items-center gap-1">
        {{ field.label }}
        <span v-if="field.required" class="text-red-500">*</span>
        <InfoIcon
          v-if="field.description"
          class="h-3 w-3 text-muted-foreground ml-1"
          :title="field.description"
        />
      </Label>
      <Input
        :id="fieldId"
        :model-value="modelValue"
        type="number"
        :min="field.validation?.min"
        :max="field.validation?.max"
        :placeholder="field.placeholder || getNumberPlaceholder()"
        :required="field.required"
        :readonly="readonly"
        :disabled="readonly"
        :class="getFieldClasses()"
        @update:model-value="handleNumberChange"
        @blur="validateField"
      />
      <p
        v-if="inheritedValue !== undefined && !readonly"
        class="text-xs text-blue-600 dark:text-blue-400"
      >
        Inherited: {{ inheritedValue }}
      </p>
      <p
        v-if="field.description && !isCompact"
        class="text-xs text-muted-foreground"
      >
        {{ field.description }}
      </p>
      <p v-if="validationError" class="text-xs text-red-600">
        {{ validationError }}
      </p>
      <p
        v-if="
          field.validation?.min !== undefined ||
          field.validation?.max !== undefined
        "
        class="text-xs text-muted-foreground"
      >
        Range: {{ field.validation?.min ?? "∞" }} -
        {{ field.validation?.max ?? "∞" }}
      </p>
    </div>

    <div v-else-if="field.type === 'boolean'">
      <div class="flex items-center justify-between">
        <div>
          <Label :for="fieldId" class="flex items-center gap-1">
            {{ field.label }}
            <span v-if="field.required" class="text-red-500">*</span>
            <InfoIcon
              v-if="field.description"
              class="h-3 w-3 text-muted-foreground ml-1"
              :title="field.description"
            />
          </Label>
          <p
            v-if="field.description && !isCompact"
            class="text-xs text-muted-foreground"
          >
            {{ field.description }}
          </p>
        </div>
        <Switch
          :id="fieldId"
          :model-value="!!modelValue"
          :disabled="readonly"
          @update:model-value="handleBooleanChange"
        />
      </div>
    </div>

    <div v-else-if="field.type === 'select'">
      <Label :for="fieldId" class="flex items-center gap-1">
        {{ field.label }}
        <span v-if="field.required" class="text-red-500">*</span>
        <InfoIcon
          v-if="field.description"
          class="h-3 w-3 text-muted-foreground ml-1"
          :title="field.description"
        />
      </Label>
      <Select
        :model-value="modelValue"
        :disabled="readonly"
        @update:model-value="handleSelectChange"
      >
        <SelectTrigger :id="fieldId" :class="getFieldClasses()">
          <SelectValue
            :placeholder="field.placeholder || `Select ${field.label}`"
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="option in field.validation?.options || []"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </SelectItem>
        </SelectContent>
      </Select>
      <p
        v-if="inheritedValue !== undefined && !readonly"
        class="text-xs text-blue-600 dark:text-blue-400"
      >
        Inherited: {{ inheritedValue }}
      </p>
      <p
        v-if="field.description && !isCompact"
        class="text-xs text-muted-foreground"
      >
        {{ field.description }}
      </p>
      <p v-if="validationError" class="text-xs text-red-600">
        {{ validationError }}
      </p>
    </div>

    <div v-else-if="field.type === 'multiselect'">
      <Label :for="fieldId" class="flex items-center gap-1">
        {{ field.label }}
        <span v-if="field.required" class="text-red-500">*</span>
        <InfoIcon
          v-if="field.description"
          class="h-3 w-3 text-muted-foreground ml-1"
          :title="field.description"
        />
      </Label>
      <div class="space-y-2 p-3 border rounded-lg" :class="getFieldClasses()">
        <div
          v-for="option in field.validation?.options || []"
          :key="option.value"
          class="flex items-center space-x-2"
        >
          <Checkbox
            :id="`${fieldId}-${option.value}`"
            :checked="
              Array.isArray(modelValue) && modelValue.includes(option.value)
            "
            :disabled="readonly"
            @update:checked="handleMultiSelectChange(option.value, $event)"
          />
          <Label
            :for="`${fieldId}-${option.value}`"
            class="text-sm font-normal cursor-pointer"
          >
            {{ option.label }}
          </Label>
        </div>
        <div
          v-if="!field.validation?.options?.length"
          class="text-sm text-muted-foreground"
        >
          No options available
        </div>
      </div>
      <p
        v-if="inheritedValue !== undefined && !readonly"
        class="text-xs text-blue-600 dark:text-blue-400"
      >
        Inherited:
        {{
          Array.isArray(inheritedValue)
            ? inheritedValue.join(", ")
            : inheritedValue
        }}
      </p>
      <p
        v-if="field.description && !isCompact"
        class="text-xs text-muted-foreground"
      >
        {{ field.description }}
      </p>
      <p v-if="validationError" class="text-xs text-red-600">
        {{ validationError }}
      </p>
    </div>

    <div v-else>
      <Label :for="fieldId" class="flex items-center gap-1">
        {{ field.label }}
        <span v-if="field.required" class="text-red-500">*</span>
        <InfoIcon
          v-if="field.description"
          class="h-3 w-3 text-muted-foreground ml-1"
          :title="field.description"
        />
      </Label>
      <Input
        :id="fieldId"
        :model-value="modelValue"
        type="text"
        :placeholder="field.placeholder || 'Enter value'"
        :required="field.required"
        :readonly="readonly"
        :disabled="readonly"
        :class="getFieldClasses()"
        @update:model-value="handleInputChange"
        @blur="validateField"
      />
      <p
        v-if="field.description && !isCompact"
        class="text-xs text-muted-foreground"
      >
        {{ field.description }}
      </p>
      <p v-if="validationError" class="text-xs text-red-600">
        {{ validationError }}
      </p>
      <Alert variant="destructive" class="mt-2">
        <AlertCircle class="h-4 w-4" />
        <AlertTitle>Unknown Field Type</AlertTitle>
        <AlertDescription>
          Field type "{{ field.type }}" is not supported. Using text input as
          fallback.
        </AlertDescription>
      </Alert>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { Info as InfoIcon, Eye, EyeOff, AlertCircle } from "lucide-vue-next";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PluginFormField } from "@/services/plugin.service";

interface Props {
  modelValue: any;
  field: PluginFormField;
  fieldId: string;
  isCompact?: boolean;
  readonly?: boolean;
  inheritedValue?: any;
}

const props = withDefaults(defineProps<Props>(), {
  isCompact: false,
  readonly: false,
  inheritedValue: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: any];
  "validation-error": [error: string | null];
}>();

const showPassword = ref(false);
const validationError = ref<string | null>(null);

function handleInputChange(value: string | number) {
  emit("update:modelValue", value);
  clearValidationError();
}

function handleNumberChange(value: number | string) {
  const numValue = value === "" ? undefined : Number(value);
  emit("update:modelValue", numValue);
  clearValidationError();
}

function handleBooleanChange(value: boolean) {
  emit("update:modelValue", value);
  clearValidationError();
}

function handleSelectChange(value: any) {
  emit("update:modelValue", value);
  clearValidationError();
}

function handleMultiSelectChange(optionValue: any, checked: boolean) {
  const currentValue = Array.isArray(props.modelValue) ? props.modelValue : [];

  if (checked) {
    if (!currentValue.includes(optionValue)) {
      emit("update:modelValue", [...currentValue, optionValue]);
    }
  } else {
    emit(
      "update:modelValue",
      currentValue.filter((v) => v !== optionValue),
    );
  }
  clearValidationError();
}

function validateField() {
  const value = props.modelValue;
  const field = props.field;

  if (
    field.required &&
    (value === undefined || value === null || value === "")
  ) {
    setValidationError(`${field.label} is required`);
    return false;
  }

  if (value !== undefined && value !== null && value !== "") {
    switch (field.type) {
      case "email":
        if (!isValidEmail(value)) {
          setValidationError("Please enter a valid email address");
          return false;
        }
        break;
      case "url":
        if (!isValidUrl(value)) {
          setValidationError("Please enter a valid URL");
          return false;
        }
        break;
      case "number":
        const numValue = Number(value);
        if (isNaN(numValue)) {
          setValidationError("Please enter a valid number");
          return false;
        }
        if (
          field.validation?.min !== undefined &&
          numValue < field.validation.min
        ) {
          setValidationError(`Value must be at least ${field.validation.min}`);
          return false;
        }
        if (
          field.validation?.max !== undefined &&
          numValue > field.validation.max
        ) {
          setValidationError(`Value must be at most ${field.validation.max}`);
          return false;
        }
        break;
      case "text":
      case "password":
        if (field.validation?.pattern) {
          const regex = new RegExp(field.validation.pattern);
          if (!regex.test(value)) {
            setValidationError(`Value does not match required pattern`);
            return false;
          }
        }
        break;
    }
  }

  clearValidationError();
  return true;
}

function setValidationError(error: string) {
  validationError.value = error;
  emit("validation-error", error);
}

function clearValidationError() {
  validationError.value = null;
  emit("validation-error", null);
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

function getFieldClasses() {
  return {
    "border-red-500": validationError.value,
    "focus:border-red-500": validationError.value,
  };
}

function getFieldPlaceholder(field: PluginFormField): string {
  switch (field.type) {
    case "email":
      return "Enter email address";
    case "url":
      return "Enter URL (https://...)";
    case "text":
      return `Enter ${field.label.toLowerCase()}`;
    default:
      return "Enter value";
  }
}

function getNumberPlaceholder(): string {
  const min = props.field.validation?.min;
  const max = props.field.validation?.max;

  if (min !== undefined && max !== undefined) {
    return `Enter number (${min}-${max})`;
  } else if (min !== undefined) {
    return `Enter number (min: ${min})`;
  } else if (max !== undefined) {
    return `Enter number (max: ${max})`;
  }

  return "Enter number";
}
</script>
