<template>
  <div v-if="step" class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">
        {{ step.title || step.stepName || "Additional Information" }}
      </h2>
      <p v-if="step.description" class="text-muted-foreground">
        {{ step.description }}
      </p>
    </header>

    <form>
      <div class="space-y-4">
        <div v-for="field in step.fields" :key="field.name">
          <FormField
            v-if="
              ['text', 'textarea', 'password', 'email'].includes(field.type)
            "
            v-slot="{ componentField }"
            :name="field.name"
          >
            <FormItem>
              <FormLabel>
                {{ field.label }}
                <span v-if="field.validation?.required" class="text-destructive"
                  >*</span
                >
              </FormLabel>
              <FormControl>
                <Textarea
                  v-if="field.type === 'textarea'"
                  v-bind="componentField"
                  :placeholder="field.settings?.placeholder || ''"
                  :rows="field.settings?.rows || 3"
                />
                <Input
                  v-else
                  v-bind="componentField"
                  :type="field.type"
                  :placeholder="field.settings?.placeholder || ''"
                />
              </FormControl>
              <FormMessage />

              <FormDescription v-if="field.description">
                {{ field.description }}
              </FormDescription>
            </FormItem>
          </FormField>
          <FormField
            v-else-if="field.type === 'number'"
            v-slot="{ componentField }"
            :name="field.name"
          >
            <FormItem>
              <FormLabel>
                {{ field.label }}
                <span v-if="field.validation?.required" class="text-destructive"
                  >*</span
                >
              </FormLabel>
              <FormControl>
                <Input
                  v-bind="componentField"
                  type="number"
                  :placeholder="field.settings?.placeholder || ''"
                  :min="field.validation?.min"
                  :max="field.validation?.max"
                />
              </FormControl>
              <FormDescription v-if="field.description">
                {{ field.description }}
              </FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField
            v-else-if="field.type === 'select'"
            v-slot="{ componentField }"
            :name="field.name"
          >
            <FormItem>
              <FormLabel>
                {{ field.label }}
                <span v-if="field.validation?.required" class="text-destructive"
                  >*</span
                >
              </FormLabel>
              <Select
                :model-value="componentField.modelValue"
                @update:model-value="componentField['onUpdate:modelValue']"
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue
                      :placeholder="
                        field.settings?.placeholder || 'Select an option'
                      "
                    />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem
                    v-for="option in (field.settings?.options as Array<{
                      label: string;
                      value: any;
                    }>) || []"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormDescription v-if="field.description">
                {{ field.description }}
              </FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField
            v-else-if="field.type === 'radio'"
            v-slot="{ componentField }"
            :name="field.name"
          >
            <FormItem class="space-y-3">
              <FormLabel>
                {{ field.label }}
                <span v-if="field.validation?.required" class="text-destructive"
                  >*</span
                >
              </FormLabel>
              <FormControl>
                <RadioGroup
                  :model-value="componentField.modelValue"
                  class="flex flex-col space-y-2"
                  @update:model-value="componentField['onUpdate:modelValue']"
                >
                  <div
                    v-for="option in (field.settings?.options as Array<{
                      label: string;
                      value: any;
                    }>) || []"
                    :key="option.value"
                    class="flex items-center space-x-2"
                  >
                    <RadioGroupItem :id="option.value" :value="option.value" />
                    <Label :for="option.value">{{ option.label }}</Label>
                  </div>
                </RadioGroup>
              </FormControl>
              <FormDescription v-if="field.description">
                {{ field.description }}
              </FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField
            v-else-if="field.type === 'checkbox'"
            v-slot="{ componentField }"
            :name="field.name"
          >
            <FormItem class="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  :checked="componentField.modelValue"
                  @update:checked="componentField['onUpdate:modelValue']"
                />
              </FormControl>
              <div class="space-y-1 leading-none">
                <FormLabel>
                  {{ field.label }}
                  <span
                    v-if="field.validation?.required"
                    class="text-destructive"
                    >*</span
                  >
                </FormLabel>
                <FormDescription v-if="field.description">
                  {{ field.description }}
                </FormDescription>
              </div>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField
            v-else-if="field.type === 'date'"
            v-slot="{ componentField }"
            :name="field.name"
          >
            <FormItem>
              <FormLabel>
                {{ field.label }}
                <span v-if="field.validation?.required" class="text-destructive"
                  >*</span
                >
              </FormLabel>
              <FormControl>
                <Input
                  v-bind="componentField"
                  type="date"
                  :placeholder="field.settings?.placeholder || ''"
                />
              </FormControl>
              <FormDescription v-if="field.description">
                {{ field.description }}
              </FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>
      </div>
      <button type="submit" class="hidden" />
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { FormStep, CalendarFormField } from "@/services/calendar.service";

interface Props {
  step: FormStep;
  stepIndex: number;
}

const props = defineProps<Props>();
const bookingStore = useBookingStore();

function getDefaultValue(field: CalendarFormField): any {
  switch (field.type) {
    case "checkbox":
      return false;
    case "number":
      return "";
    default:
      return "";
  }
}

const validationSchema = computed(() => {
  const schema: Record<string, z.ZodTypeAny> = {};

  props.step.fields.forEach((field: CalendarFormField) => {
    schema[field.name] = createFieldSchema(field);
  });

  return toTypedSchema(z.object(schema));
});

const getInitialValues = () => {
  const stepData = bookingStore.formData.stepData[props.stepIndex] || {};
  const values: Record<string, any> = {};

  props.step.fields.forEach((field) => {
    values[field.name] = stepData[field.name] ?? getDefaultValue(field);
  });

  return values;
};

const { values, meta, setValues, resetForm } = useForm({
  validationSchema: validationSchema,
  initialValues: getInitialValues(),
});

watch(
  values,
  (newValues) => {
    bookingStore.updateStepData(props.stepIndex, newValues);
  },
  { deep: true },
);

watch(
  () => meta.value.valid,
  (isValid) => {
    bookingStore.updateStepValidation(props.stepIndex, isValid);
  },
  { immediate: true },
);

watch(
  () => bookingStore.formData.stepData[props.stepIndex],
  (newStoreData) => {
    if (newStoreData && Object.keys(newStoreData).length > 0) {
      setValues(newStoreData);
    } else {
      resetForm({
        values: getInitialValues(),
      });
    }
  },
  { deep: true },
);

function createFieldSchema(field: CalendarFormField): z.ZodTypeAny {
  const { type, validation = {} } = field;
  let schema: z.ZodTypeAny;

  switch (type) {
    case "text":
    case "textarea":
    case "password":
      schema = z.string();
      if (validation.minLength)
        schema = (schema as z.ZodString).min(validation.minLength);
      if (validation.maxLength)
        schema = (schema as z.ZodString).max(validation.maxLength);
      if (validation.pattern)
        schema = (schema as z.ZodString).regex(new RegExp(validation.pattern));
      break;

    case "email":
      schema = z.string().email();
      if (validation.minLength)
        schema = (schema as z.ZodString).min(validation.minLength);
      if (validation.maxLength)
        schema = (schema as z.ZodString).max(validation.maxLength);
      break;

    case "number":
      schema = z.union([z.string().length(0), z.coerce.number()]);
      if (validation.min !== undefined)
        schema = z.union([
          z.string().length(0),
          z.coerce.number().min(validation.min),
        ]);
      if (validation.max !== undefined)
        schema = z.union([
          z.string().length(0),
          z.coerce.number().max(validation.max),
        ]);
      if (validation.min !== undefined && validation.max !== undefined)
        schema = z.union([
          z.string().length(0),
          z.coerce.number().min(validation.min).max(validation.max),
        ]);
      break;

    case "select":
    case "radio":
      const options = field.settings?.options?.map((o: any) => o.value) || [];
      schema =
        options.length > 0
          ? z.enum(options as [string, ...string[]])
          : z.string();
      break;

    case "checkbox":
      schema = z.boolean();
      break;

    case "date":
      schema = z.string().refine((val) => !val || !isNaN(Date.parse(val)), {
        message: "Invalid date format",
      });
      break;

    default:
      schema = z.string();
  }

  return validation.required ? schema : schema.optional();
}
</script>
