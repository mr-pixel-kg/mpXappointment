<script setup lang="ts">
import {
  type FormStep,
  type FormSchema,
  type ConditionGroup,
  type BookingSource,
  computed,
  useConditions,
  useBooking,
  FormStepType,
  resolveTemplate,
  warnUnresolved,
} from '#imports';

const props = defineProps<{
  step: FormStep;
  schema: FormSchema;
  values: Record<string, unknown>;
  errors: Record<string, string>;
  disabled?: boolean;
  previewMode?: boolean;
  calendarFormId?: string;
  availabilitySource?: BookingSource;
}>();

const emit = defineEmits<{
  'update:value': [fieldId: string, value: unknown];
}>();

const booking = props.previewMode ? null : useBooking();

const valuesRef = computed(() => props.values);
const { evaluateCondition } = useConditions(valuesRef);

function isFieldVisible(field: { visibleIf?: ConditionGroup; visible?: boolean }): boolean {
  if (field.visible === false) return false;
  if (field.visibleIf) {
    return evaluateCondition(field.visibleIf);
  }
  return true;
}

const visibleFields = computed(() => {
  if (props.step.type !== FormStepType.CUSTOM || !props.step.fields) return [];
  return props.step.fields.filter(isFieldVisible);
});

function isFieldLocked(fieldId: string): boolean {
  return booking?.isFieldLocked(fieldId) ?? false;
}

function handleFieldUpdate(fieldId: string, value: unknown) {
  emit('update:value', fieldId, value);
}

const templateComponent = computed(() => {
  if (props.step.type !== FormStepType.TEMPLATE || !props.step.templateType) return null;
  const component = resolveTemplate(props.step.templateType);
  if (!component) {
    warnUnresolved('template', props.step.templateType);
  }
  return component ?? null;
});
</script>

<template>
  <div>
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
        :disabled="disabled || isFieldLocked(field.id)"
        @update:model-value="handleFieldUpdate(field.id, $event)"
      />
    </div>

    <component
      :is="templateComponent"
      v-else-if="templateComponent"
      :step="step"
      :schema="schema"
      :values="values"
      :errors="errors"
      :disabled="disabled"
      :preview-mode="previewMode"
      :calendar-form-id="calendarFormId"
      :availability-source="availabilitySource"
      @update:value="handleFieldUpdate"
    />
  </div>
</template>
