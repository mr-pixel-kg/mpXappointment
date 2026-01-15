<script setup lang="ts">
import { computed } from 'vue';
import { FormStepType, TemplateStepType, type FormStep, type FormSchema } from '@/types';
import { useConditions } from './useConditions';
import FieldRenderer from './FieldRenderer.vue';
import { DateTimeSelectTemplate, ContactInfoTemplate, SummaryTemplate } from './templates';

const props = defineProps<{
  step: FormStep;
  schema: FormSchema;
  values: Record<string, unknown>;
  errors: Record<string, string>;
  disabled?: boolean;
  previewMode?: boolean;
}>();

const emit = defineEmits<{
  'update:value': [fieldId: string, value: unknown];
}>();

const valuesRef = computed(() => props.values);
const { evaluateCondition } = useConditions(valuesRef);

function isFieldVisible(field: { visibleIf?: unknown; visible?: boolean }): boolean {
  if (field.visible === false) return false;
  if (field.visibleIf) {
    return evaluateCondition(field.visibleIf as Parameters<typeof evaluateCondition>[0]);
  }
  return true;
}

const visibleFields = computed(() => {
  if (props.step.type !== FormStepType.CUSTOM || !props.step.fields) return [];
  return props.step.fields.filter(isFieldVisible);
});

function handleFieldUpdate(fieldId: string, value: unknown) {
  emit('update:value', fieldId, value);
}

const dateTimeSelectValue = computed({
  get: () => ({
    date: (props.values.date as string) ?? '',
    time: (props.values.time as string) ?? '',
    duration: (props.values.duration as number) ?? 30,
  }),
  set: (val) => {
    emit('update:value', 'date', val.date);
    emit('update:value', 'time', val.time);
    emit('update:value', 'duration', val.duration);
  },
});

const contactInfoValue = computed({
  get: () => ({
    firstName: (props.values.firstName as string) ?? '',
    lastName: (props.values.lastName as string) ?? '',
    email: (props.values.email as string) ?? '',
    phone: (props.values.phone as string) ?? '',
  }),
  set: (val) => {
    emit('update:value', 'firstName', val.firstName);
    emit('update:value', 'lastName', val.lastName);
    emit('update:value', 'email', val.email);
    emit('update:value', 'phone', val.phone);
  },
});
</script>

<template>
  <div v-if="step.type === FormStepType.CUSTOM" class="space-y-6">
    <div v-if="step.title || step.description" class="mb-6">
      <h2 v-if="step.title" class="text-xl font-semibold">
        {{ step.title }}
      </h2>
      <p v-if="step.description" class="text-muted-foreground mt-1">
        {{ step.description }}
      </p>
    </div>

    <FieldRenderer
      v-for="field in visibleFields"
      :key="field.id"
      :field="field"
      :model-value="values[field.id]"
      :error="errors[field.id]"
      :disabled="disabled"
      @update:model-value="handleFieldUpdate(field.id, $event)"
    />
  </div>

  <template v-else-if="step.type === FormStepType.TEMPLATE">
    <DateTimeSelectTemplate
      v-if="step.templateType === TemplateStepType.DATE_TIME_SELECT"
      v-model="dateTimeSelectValue"
      :step="step"
      :errors="errors"
      :disabled="disabled"
      :preview-mode="previewMode"
    />

    <ContactInfoTemplate
      v-else-if="step.templateType === TemplateStepType.CONTACT_INFO"
      v-model="contactInfoValue"
      :step="step"
      :errors="errors"
      :disabled="disabled"
    />

    <SummaryTemplate
      v-else-if="step.templateType === TemplateStepType.SUMMARY"
      :step="step"
      :schema="schema"
      :all-values="values"
    />
  </template>
</template>
