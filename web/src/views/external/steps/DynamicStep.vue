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
        <div v-for="field in step.fields" :key="field.fieldId">
          <FormField
            v-if="
              ['text', 'textarea', 'password', 'email'].includes(field.type)
            "
            v-slot="{ componentField }"
            :name="field.fieldId"
          >
            <FormItem>
              <FormLabel>
                {{ field.label }}
                <span v-if="field.required" class="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Textarea
                  v-if="field.type === 'textarea'"
                  v-bind="componentField"
                  :placeholder="field.placeholder || ''"
                  :rows="3"
                />
                <Input
                  v-else
                  v-bind="componentField"
                  :type="field.type"
                  :placeholder="field.placeholder || ''"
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
            :name="field.fieldId"
          >
            <FormItem>
              <FormLabel>
                {{ field.label }}
                <span v-if="field.required" class="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input
                  v-bind="componentField"
                  type="number"
                  :placeholder="field.placeholder || ''"
                />
              </FormControl>
              <FormDescription v-if="field.description">
                {{ field.description }}
              </FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField
            v-else-if="field.type === 'dropdown'"
            v-slot="{ componentField }"
            :name="field.fieldId"
          >
            <FormItem>
              <FormLabel>
                {{ field.label }}
                <span v-if="field.required" class="text-destructive">*</span>
              </FormLabel>
              <Select
                :model-value="componentField.modelValue"
                @update:model-value="componentField['onUpdate:modelValue']"
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue
                      :placeholder="field.placeholder || 'Select an option'"
                    />
                  </SelectTrigger>
                </FormControl>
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
              <FormDescription v-if="field.description">
                {{ field.description }}
              </FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField
            v-else-if="field.type === 'radio'"
            v-slot="{ componentField }"
            :name="field.fieldId"
          >
            <FormItem class="space-y-3">
              <FormLabel>
                {{ field.label }}
                <span v-if="field.required" class="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <RadioGroup
                  :model-value="componentField.modelValue"
                  class="flex flex-col space-y-2"
                  @update:model-value="componentField['onUpdate:modelValue']"
                >
                  <div
                    v-for="option in getFieldOptions(field)"
                    :key="getOptionValue(option)"
                    class="flex items-center space-x-2"
                  >
                    <RadioGroupItem
                      :id="getOptionValue(option)"
                      :value="getOptionValue(option)"
                    />
                    <Label :for="getOptionValue(option)">{{
                      getOptionLabel(option)
                    }}</Label>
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
            :name="field.fieldId"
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
                  <span v-if="field.required" class="text-destructive">*</span>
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
            :name="field.fieldId"
          >
            <FormItem>
              <FormLabel>
                {{ field.label }}
                <span v-if="field.required" class="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input
                  v-bind="componentField"
                  type="date"
                  :placeholder="field.placeholder || ''"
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
import type { Step, Field } from "@/services/forms.service";

interface Props {
  step: Step;
  stepIndex: number;
}

const props = defineProps<Props>();
const bookingStore = useBookingStore();

function getDefaultValue(field: Field): any {
  switch (field.type) {
    case "checkbox":
      return false;
    case "number":
      return "";
    default:
      return "";
  }
}

function getFieldOptions(field: Field): any[] {
  if (!field.valueSource || !field.valueSource.values) return [];
  return field.valueSource.values;
}

function getOptionValue(option: any): string {
  if (typeof option === "string") return option;
  if (typeof option === "number") return String(option);
  if (option && typeof option === "object") {
    return option.value || option.label || String(option);
  }
  return String(option);
}

function getOptionLabel(option: any): string {
  if (typeof option === "string") return option;
  if (typeof option === "number") return String(option);
  if (option && typeof option === "object") {
    return option.label || option.value || String(option);
  }
  return String(option);
}

const validationSchema = computed(() => {
  const schema: Record<string, z.ZodTypeAny> = {};

  props.step.fields.forEach((field: Field) => {
    schema[field.fieldId] = createFieldSchema(field);
  });

  return toTypedSchema(z.object(schema));
});

const getInitialValues = () => {
  const formData = bookingStore.formData.formSubmissionData || {};
  const values: Record<string, any> = {};

  props.step.fields.forEach((field) => {
    values[field.fieldId] = formData[field.fieldId] ?? getDefaultValue(field);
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
    bookingStore.updateFormData(newValues);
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
  () => bookingStore.formData.formSubmissionData,
  (newStoreData) => {
    if (newStoreData && Object.keys(newStoreData).length > 0) {
      const stepValues: Record<string, any> = {};
      props.step.fields.forEach((field) => {
        if (field.fieldId in newStoreData) {
          stepValues[field.fieldId] = newStoreData[field.fieldId];
        }
      });
      if (Object.keys(stepValues).length > 0) {
        setValues(stepValues);
      }
    } else {
      resetForm({
        values: getInitialValues(),
      });
    }
  },
  { deep: true },
);

function createFieldSchema(field: Field): z.ZodTypeAny {
  const { type, required = false } = field;
  let schema: z.ZodTypeAny;

  switch (type) {
    case "text":
    case "textarea":
    case "password":
      if (required) {
        schema = z.string().min(1, "This field is required");
      } else {
        schema = z.string();
      }
      break;

    case "email":
      if (required) {
        schema = z
          .string()
          .min(1, "This field is required")
          .email("Please enter a valid email address");
      } else {
        schema = z.string().email("Please enter a valid email address");
      }
      break;

    case "number":
      if (required) {
        schema = z.union([
          z.string().min(1, "This field is required").pipe(z.coerce.number()),
          z.number(),
        ]);
      } else {
        schema = z.union([z.string().length(0), z.coerce.number()]);
      }
      break;

    case "dropdown":
    case "radio":
      const options =
        field.valueSource?.values?.map((option: any) =>
          typeof option === "string" ? option : option.value || option.label,
        ) || [];

      if (options.length > 0) {
        if (required) {
          schema = z.enum(options as [string, ...string[]], {
            errorMap: () => ({ message: "Please select an option" }),
          });
        } else {
          schema = z.enum(options as [string, ...string[]]).optional();
        }
      } else {
        if (required) {
          schema = z.string().min(1, "Please select an option");
        } else {
          schema = z.string().optional();
        }
      }
      break;

    case "checkbox":
      if (required) {
        schema = z.boolean().refine((val) => val === true, {
          message: "This field is required",
        });
      } else {
        schema = z.boolean();
      }
      break;

    case "date":
      if (required) {
        schema = z
          .string()
          .min(1, "This field is required")
          .refine((val) => !isNaN(Date.parse(val)), {
            message: "Please enter a valid date",
          });
      } else {
        schema = z.string().refine((val) => !val || !isNaN(Date.parse(val)), {
          message: "Please enter a valid date",
        });
      }
      break;

    default:
      if (required) {
        schema = z.string().min(1, "This field is required");
      } else {
        schema = z.string();
      }
  }

  return required ? schema : schema.optional();
}
</script>
