<template>
  <div v-if="step" class="space-y-6">
    <header class="text-center space-y-2">
      <div
        class="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2"
      >
        <FileText class="w-6 h-6 text-primary" />
      </div>
      <h2 class="text-2xl font-bold tracking-tight">
        {{ step.title || t("external.steps.dynamic.additionalInformation") }}
      </h2>
      <p v-if="step.description" class="text-muted-foreground text-sm">
        {{ step.description }}
      </p>
    </header>

    <form @submit.prevent>
      <div class="space-y-4">
        <div v-for="field in visibleFields" :key="field.name">
          <!-- Text/Textarea/Email/URL/Tel fields -->
          <div
            v-if="
              ['text', 'textarea', 'email', 'url', 'tel'].includes(field.type)
            "
          >
            <div class="space-y-2">
              <label class="text-sm font-medium leading-none">
                {{ field.label }}
                <span v-if="getFieldRequired(field)" class="text-destructive"
                  >*</span
                >
              </label>
              <div v-if="field.type === 'textarea'" class="relative">
                <component
                  :is="getFieldIcon(field.type)"
                  class="absolute left-3 top-3 w-4 h-4 text-muted-foreground"
                />
                <Textarea
                  v-model="createFieldBinding(field.name).value"
                  :rows="3"
                  :disabled="getFieldDisabled(field)"
                  class="pl-10"
                />
              </div>
              <div v-else class="relative">
                <component
                  :is="getFieldIcon(field.type)"
                  class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                />
                <Input
                  v-model="createFieldBinding(field.name).value"
                  :type="field.type"
                  :disabled="getFieldDisabled(field)"
                  class="pl-10"
                />
              </div>
              <p v-if="field.description" class="text-sm text-muted-foreground">
                {{ field.description }}
              </p>
            </div>
          </div>

          <!-- Number field -->
          <div v-else-if="field.type === 'number'">
            <div class="space-y-2">
              <label class="text-sm font-medium leading-none">
                {{ field.label }}
                <span v-if="getFieldRequired(field)" class="text-destructive"
                  >*</span
                >
              </label>
              <div class="relative">
                <Hash
                  class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                />
                <Input
                  v-model="createFieldBinding(field.name).value"
                  type="number"
                  :placeholder="field.placeholder || ''"
                  :disabled="getFieldDisabled(field)"
                  class="pl-10"
                />
              </div>
              <p v-if="field.description" class="text-sm text-muted-foreground">
                {{ field.description }}
              </p>
            </div>
          </div>

          <!-- Select field -->
          <div v-else-if="field.type === 'select'">
            <div class="space-y-2">
              <label class="text-sm font-medium leading-none">
                {{ field.label }}
                <span v-if="getFieldRequired(field)" class="text-destructive"
                  >*</span
                >
              </label>
              <Select
                v-model="createFieldBinding(field.name).value"
                :disabled="getFieldDisabled(field)"
              >
                <SelectTrigger>
                  <SelectValue
                    :placeholder="
                      field.placeholder ||
                      t('external.steps.dynamic.selectPlaceholder')
                    "
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="option in getFieldOptions(field)"
                    :key="getOptionValue(option)"
                    :value="getOptionValue(option)"
                  >
                    {{ getOptionLabel(option) }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <p v-if="field.description" class="text-sm text-muted-foreground">
                {{ field.description }}
              </p>
            </div>
          </div>

          <!-- Radio field -->
          <div v-else-if="field.type === 'radio'">
            <div class="space-y-3">
              <label class="text-sm font-medium leading-none">
                {{ field.label }}
                <span v-if="getFieldRequired(field)" class="text-destructive"
                  >*</span
                >
              </label>
              <RadioGroup
                v-model="createFieldBinding(field.name).value"
                class="flex flex-col gap-2"
                :disabled="getFieldDisabled(field)"
              >
                <div
                  v-for="option in getFieldOptions(field)"
                  :key="getOptionValue(option)"
                  class="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/50 transition-colors -mx-2"
                >
                  <RadioGroupItem
                    :id="`${field.name}-${getOptionValue(option)}`"
                    :value="getOptionValue(option)"
                  />
                  <Label
                    :for="`${field.name}-${getOptionValue(option)}`"
                    class="cursor-pointer flex-1"
                  >
                    {{ getOptionLabel(option) }}
                  </Label>
                </div>
              </RadioGroup>
              <p v-if="field.description" class="text-sm text-muted-foreground">
                {{ field.description }}
              </p>
            </div>
          </div>

          <!-- Checkbox field -->
          <div v-else-if="field.type === 'checkbox'">
            <div class="flex items-start gap-3">
              <Checkbox
                v-model:checked="createFieldBinding(field.name).value"
                :disabled="getFieldDisabled(field)"
                class="mt-0.5"
              />
              <div class="space-y-1 leading-none">
                <label class="text-sm font-medium leading-none cursor-pointer">
                  {{ field.label }}
                  <span v-if="getFieldRequired(field)" class="text-destructive"
                    >*</span
                  >
                </label>
                <p
                  v-if="field.description"
                  class="text-sm text-muted-foreground"
                >
                  {{ field.description }}
                </p>
              </div>
            </div>
          </div>

          <!-- Switch field -->
          <div v-else-if="field.type === 'switch'">
            <div class="flex items-center justify-between gap-3">
              <div class="space-y-1 leading-none">
                <label class="text-sm font-medium leading-none">
                  {{ field.label }}
                  <span v-if="getFieldRequired(field)" class="text-destructive"
                    >*</span
                  >
                </label>
                <p
                  v-if="field.description"
                  class="text-sm text-muted-foreground"
                >
                  {{ field.description }}
                </p>
              </div>
              <Switch
                v-model="createFieldBinding(field.name).value"
                :disabled="getFieldDisabled(field)"
              />
            </div>
          </div>

          <!-- Date field -->
          <div v-else-if="field.type === 'date'">
            <div class="space-y-2">
              <label class="text-sm font-medium leading-none">
                {{ field.label }}
                <span v-if="getFieldRequired(field)" class="text-destructive"
                  >*</span
                >
              </label>
              <div class="relative">
                <Calendar
                  class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                />
                <Input
                  v-model="createFieldBinding(field.name).value"
                  type="date"
                  :placeholder="field.placeholder || ''"
                  :disabled="getFieldDisabled(field)"
                  class="pl-10"
                />
              </div>
              <p v-if="field.description" class="text-sm text-muted-foreground">
                {{ field.description }}
              </p>
            </div>
          </div>

          <!-- DateTime field -->
          <div v-else-if="field.type === 'datetime'">
            <div class="space-y-2">
              <label class="text-sm font-medium leading-none">
                {{ field.label }}
                <span v-if="getFieldRequired(field)" class="text-destructive"
                  >*</span
                >
              </label>
              <div class="relative">
                <CalendarClock
                  class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                />
                <Input
                  v-model="createFieldBinding(field.name).value"
                  type="datetime-local"
                  :placeholder="field.placeholder || ''"
                  :disabled="getFieldDisabled(field)"
                  class="pl-10"
                />
              </div>
              <p v-if="field.description" class="text-sm text-muted-foreground">
                {{ field.description }}
              </p>
            </div>
          </div>

          <!-- Time field -->
          <div v-else-if="field.type === 'time'">
            <div class="space-y-2">
              <label class="text-sm font-medium leading-none">
                {{ field.label }}
                <span v-if="getFieldRequired(field)" class="text-destructive"
                  >*</span
                >
              </label>
              <div class="relative">
                <Clock
                  class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                />
                <Input
                  v-model="createFieldBinding(field.name).value"
                  type="time"
                  :placeholder="field.placeholder || ''"
                  :disabled="getFieldDisabled(field)"
                  class="pl-10"
                />
              </div>
              <p v-if="field.description" class="text-sm text-muted-foreground">
                {{ field.description }}
              </p>
            </div>
          </div>

          <!-- Password field -->
          <div v-else-if="field.type === 'password'">
            <div class="space-y-2">
              <label class="text-sm font-medium leading-none">
                {{ field.label }}
                <span v-if="getFieldRequired(field)" class="text-destructive"
                  >*</span
                >
              </label>
              <div class="relative">
                <Lock
                  class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                />
                <Input
                  v-model="createFieldBinding(field.name).value"
                  type="password"
                  :placeholder="field.placeholder || ''"
                  :disabled="getFieldDisabled(field)"
                  class="pl-10"
                />
              </div>
              <p v-if="field.description" class="text-sm text-muted-foreground">
                {{ field.description }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, toRef, type Component } from "vue";
import { useI18n } from "vue-i18n";
import {
  FileText,
  Mail,
  Phone,
  Link,
  Type,
  Hash,
  Calendar,
  Clock,
  CalendarClock,
  Lock,
  AlignLeft,
} from "lucide-vue-next";

const { t } = useI18n();

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBookingStore } from "@/stores/booking.store";
import type {
  FormStep,
  FormField as FormFieldType,
} from "@/services/forms.service";
import {
  isValidEmail,
  isValidRequired,
  isValidNumber,
  isValidDate,
} from "@/utils/validation";
import { useFormConditions } from "@/composables/UseFormConditions.ts";

interface Props {
  step: FormStep;
  stepIndex: number;
}

const props = defineProps<Props>();
const bookingStore = useBookingStore();

const formDataRef = toRef(bookingStore, "formData");
const formStepsRef = computed(() => bookingStore.form?.steps || []);
const { isFieldVisible, isFieldRequired, isFieldDisabled } = useFormConditions(
  formDataRef,
  formStepsRef,
);

const visibleFields = computed(() => {
  if (!props.step.fields) return [];
  return props.step.fields.filter((field) =>
    isFieldVisible(field, props.stepIndex),
  );
});

const fieldIconMap: Record<string, Component> = {
  email: Mail,
  tel: Phone,
  url: Link,
  text: Type,
  number: Hash,
  date: Calendar,
  time: Clock,
  datetime: CalendarClock,
  password: Lock,
  textarea: AlignLeft,
};

const getFieldIcon = (type: string): Component => fieldIconMap[type] || Type;

const getFieldRequired = (field: FormFieldType): boolean => {
  return isFieldRequired(field, props.stepIndex);
};

const getFieldDisabled = (field: FormFieldType): boolean => {
  return isFieldDisabled(field, props.stepIndex);
};

// Helper to create direct field binding
const createFieldBinding = (fieldName: string) => {
  const field = props.step.fields?.find((f) => f.name === fieldName);
  const getDefaultValue = () => {
    if (field?.defaultValue !== undefined && field?.defaultValue !== null) {
      return field.defaultValue;
    }
    // Return appropriate default based on field type
    if (field?.type === "checkbox" || field?.type === "switch") {
      return false;
    }
    return "";
  };

  return computed({
    get: () =>
      bookingStore.formData[props.stepIndex]?.[fieldName] ?? getDefaultValue(),
    set: (value: any) =>
      bookingStore.updateField(props.stepIndex, fieldName, value),
  });
};

const getFieldOptions = (field: FormFieldType): any[] => {
  return field.options || [];
};

const getOptionValue = (option: any): string => {
  if (typeof option === "string") return option;
  if (typeof option === "number") return String(option);
  if (option && typeof option === "object") {
    return String(option.value ?? option.label ?? option);
  }
  return String(option);
};

const getOptionLabel = (option: any): string => {
  if (typeof option === "string") return option;
  if (typeof option === "number") return String(option);
  if (option && typeof option === "object") {
    return String(option.label ?? option.value ?? option);
  }
  return String(option);
};

// Validation helper for individual fields
const validateField = (field: FormFieldType, value: any): boolean => {
  if (!isFieldVisible(field, props.stepIndex)) {
    return true;
  }

  const fieldRequired = isFieldRequired(field, props.stepIndex);

  // Check required fields
  if (fieldRequired && !isValidRequired(value)) {
    return false;
  }

  // Skip validation if field is empty and not required
  if (!value && !fieldRequired) {
    return true;
  }

  // Type-specific validation
  switch (field.type) {
    case "email":
      return isValidEmail(value);
    case "number":
      return isValidNumber(value);
    case "date":
      return isValidDate(value);
    case "select":
    case "radio":
      // Check if value is in options
      if (field.options) {
        const options = getFieldOptions(field);
        return options.some(
          (option) => getOptionValue(option) === String(value),
        );
      }
      return true;
    case "checkbox":
      // For checkboxes, we just need to ensure it's a boolean if required
      if (field.required && typeof value !== "boolean") {
        return false;
      }
      return true;
    default:
      return true; // Text fields and others are valid if they pass the required check
  }
};

// Overall step validation
const isValid = computed(() => {
  if (!props.step.fields || props.step.fields.length === 0) {
    return true; // Steps with no fields are always valid
  }

  return props.step.fields.every((field) => {
    const value = bookingStore.formData[props.stepIndex]?.[field.name];
    return validateField(field, value);
  });
});

// Expose isValid to parent component
defineExpose({
  isValid,
});
</script>
