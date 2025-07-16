<template>
  <form v-if="step" class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">
        {{ step.stepName || "Additional Information" }}
      </h2>
      <p v-if="step.description" class="text-muted-foreground">
        {{ step.description }}
      </p>
    </header>

    <div class="space-y-4">
      <DynamicField
        v-for="field in step.fields"
        :key="field.name"
        :field="field"
        :model-value="formData.stepData[stepIndex]?.[field.name]"
        @update:model-value="(value) => updateFieldValue(field.name, value)"
      />
    </div>
  </form>
</template>

<script setup>
import { watch, computed } from "vue";
import { useForm } from "vee-validate";
import { z } from "zod";
import { toTypedSchema } from "@vee-validate/zod";

import DynamicField from "./fields/DynamicField.vue";

import { useExternalStore } from "@/stores/external.store.js";

const props = defineProps({
  step: {
    type: Object,
    required: true,
  },
  stepIndex: {
    type: Number,
    required: true,
  },
  formData: {
    type: Object,
    required: true,
  },
});

const store = useExternalStore();

const getFieldSchema = (field) => {
  const { type, validation = {}, settings = {} } = field;

  const withPattern = (schema) =>
    validation.pattern ? schema.regex(new RegExp(validation.pattern)) : schema;

  const schema = (() => {
    switch (type) {
      case "text":
      case "password":
      case "textarea":
        return withPattern(z.string())
          .min(validation.minLength || 0)
          .max(validation.maxLength || Infinity);
      case "email":
        return withPattern(z.string().email())
          .min(validation.minLength || 0)
          .max(validation.maxLength || Infinity);
      case "number":
        return z.preprocess(
          (val) => (val === "" ? undefined : Number(val)),
          z.number({ invalid_type_error: "Must be a number" }),
        );
      case "select":
      case "radio":
        return z.enum(settings.options?.map((o) => o.value) || [""]);
      case "checkbox":
        return z.boolean();
      case "date":
        return z.string().refine((val) => !val || !isNaN(Date.parse(val)));
      default:
        return z.string();
    }
  })();

  return validation.required
    ? schema.refine((val) =>
        type === "checkbox"
          ? val === true
          : typeof val === "string"
            ? val.trim() !== ""
            : val != null,
      )
    : schema.optional();
};

const validationSchema = computed(() =>
  toTypedSchema(
    z.object(
      Object.fromEntries(
        (props.step?.fields || []).map((f) => [f.name, getFieldSchema(f)]),
      ),
    ),
  ),
);

const { meta, values, errors, setValues } = useForm({
  validationSchema,
});

const updateFieldValue = (fieldName, value) => {
  const currentData = { ...props.formData.stepData[props.stepIndex] };
  currentData[fieldName] = value;
  store.updateStepData(props.stepIndex, currentData);

  setValues({ ...values, [fieldName]: value });
};

watch(
  () => meta.value.valid,
  (isValid) => {
    store.updateStepValidation(props.stepIndex, isValid, errors.value);
  },
  { immediate: true },
);

watch(
  () => errors.value,
  (errs) => {
    store.updateStepValidation(props.stepIndex, meta.value.valid, errs);
  },
  { deep: true },
);

watch(
  () => props.formData.stepData[props.stepIndex],
  (newData) => {
    if (newData) {
      setValues(newData);
    }
  },
  { deep: true, immediate: true },
);
</script>
