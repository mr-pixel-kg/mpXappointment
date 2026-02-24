<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ChevronLeft, ChevronRight, Send } from 'lucide-vue-next';
import { Button } from '~/components/ui/button';
import { Card, CardContent } from '~/components/ui/card';
import { Alert, AlertDescription } from '~/components/ui/alert';
import {
  FormStepType,
  TemplateStepType,
  FormFieldType,
  type FormSchema,
  type FormField,
} from '~/types';
import { useConditions } from './useConditions';
import { EMAIL_REGEX, isLayoutElement } from './utils';
import FormStepper from './FormStepper.vue';
import StepRenderer from './StepRenderer.vue';

const props = defineProps<{
  schema: FormSchema | null;
  previewMode?: boolean;
  initialData?: Record<string, unknown>;
  calendarFormId?: string;
}>();

const emit = defineEmits<{
  submit: [data: Record<string, unknown>];
}>();

const { t } = useI18n();

const currentStepIndex = ref(0);
const values = ref<Record<string, unknown>>({});
const errors = ref<Record<string, string>>({});
const isSubmitting = ref(false);

watch(
  () => props.initialData,
  (data) => {
    if (data) {
      values.value = { ...data };
    }
  },
  { immediate: true },
);

watch(
  () => props.schema,
  () => {
    currentStepIndex.value = 0;
    errors.value = {};
  },
);

const valuesRef = computed(() => values.value);
const { evaluateCondition } = useConditions(valuesRef);

const visibleSteps = computed(() => {
  if (!props.schema?.steps) return [];
  return props.schema.steps.filter((step) => {
    if (step.visibleIf) {
      return evaluateCondition(step.visibleIf);
    }
    return true;
  });
});

const currentStep = computed(() => visibleSteps.value[currentStepIndex.value] || null);
const isFirstStep = computed(() => currentStepIndex.value === 0);
const isLastStep = computed(() => currentStepIndex.value === visibleSteps.value.length - 1);
const hasSteps = computed(() => visibleSteps.value.length > 0);

function isFieldRequired(field: FormField): boolean {
  if (field.required) return true;
  if (field.requiredIf) {
    return evaluateCondition(field.requiredIf);
  }
  return false;
}

function validateField(field: FormField): boolean {
  const value = values.value[field.id];

  if (isFieldRequired(field)) {
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      (Array.isArray(value) && value.length === 0)
    ) {
      errors.value[field.id] = t('forms.render.validation.required');
      return false;
    }
  }

  if (value === undefined || value === null || value === '') return true;

  if (typeof value === 'string' && field.validation) {
    if (field.validation.minLength && value.length < field.validation.minLength) {
      errors.value[field.id] =
        field.validation.customError ||
        t('forms.render.validation.minLength', { min: field.validation.minLength });
      return false;
    }
    if (field.validation.maxLength && value.length > field.validation.maxLength) {
      errors.value[field.id] =
        field.validation.customError ||
        t('forms.render.validation.maxLength', { max: field.validation.maxLength });
      return false;
    }
    if (field.validation.pattern) {
      const regex = new RegExp(field.validation.pattern);
      if (!regex.test(value)) {
        errors.value[field.id] =
          field.validation.customError || t('forms.render.validation.pattern');
        return false;
      }
    }
  }

  if (typeof value === 'number' && field.validation) {
    if (field.validation.min !== undefined && value < field.validation.min) {
      errors.value[field.id] =
        field.validation.customError ||
        t('forms.render.validation.min', { min: field.validation.min });
      return false;
    }
    if (field.validation.max !== undefined && value > field.validation.max) {
      errors.value[field.id] =
        field.validation.customError ||
        t('forms.render.validation.max', { max: field.validation.max });
      return false;
    }
  }

  if (field.type === FormFieldType.RATING && typeof value === 'number') {
    const rateMin = field.rateMin ?? 1;
    const rateMax = field.rateMax ?? 5;
    if (value < rateMin || value > rateMax) {
      errors.value[field.id] = t('forms.render.validation.ratingRange', {
        min: rateMin,
        max: rateMax,
      });
      return false;
    }
  }

  if (Array.isArray(value) && field.validation) {
    if (field.validation.minItems !== undefined && value.length < field.validation.minItems) {
      errors.value[field.id] =
        field.validation.customError ||
        t('forms.render.validation.minItems', { min: field.validation.minItems });
      return false;
    }
    if (field.validation.maxItems !== undefined && value.length > field.validation.maxItems) {
      errors.value[field.id] =
        field.validation.customError ||
        t('forms.render.validation.maxItems', { max: field.validation.maxItems });
      return false;
    }
  }

  if (
    (field.type === FormFieldType.DATE || field.type === FormFieldType.DATETIME) &&
    typeof value === 'string' &&
    field.validation
  ) {
    const dateValue = new Date(value);
    if (!isNaN(dateValue.getTime())) {
      if (field.validation.minDate) {
        const minDate = new Date(field.validation.minDate);
        if (!isNaN(minDate.getTime()) && dateValue < minDate) {
          errors.value[field.id] =
            field.validation.customError || t('forms.render.validation.minDate');
          return false;
        }
      }
      if (field.validation.maxDate) {
        const maxDate = new Date(field.validation.maxDate);
        if (!isNaN(maxDate.getTime()) && dateValue > maxDate) {
          errors.value[field.id] =
            field.validation.customError || t('forms.render.validation.maxDate');
          return false;
        }
      }
    }
  }

  if (field.type === FormFieldType.EMAIL && typeof value === 'string') {
    if (!EMAIL_REGEX.test(value)) {
      errors.value[field.id] = t('forms.render.validation.email');
      return false;
    }
  }

  if (field.options && field.options.length > 0 && value !== undefined && value !== null) {
    const validValues = field.options.map((o) => o.value);
    if (Array.isArray(value)) {
      const invalidValues = value.filter((v) => !validValues.includes(String(v)));
      if (invalidValues.length > 0) {
        errors.value[field.id] = t('forms.render.validation.invalidOption');
        return false;
      }
    } else {
      if (!validValues.includes(String(value))) {
        errors.value[field.id] = t('forms.render.validation.invalidOption');
        return false;
      }
    }
  }

  return true;
}

function validateCurrentStep(): boolean {
  errors.value = {};
  const step = currentStep.value;
  if (!step) return true;

  let isValid = true;

  if (step.fields && step.fields.length > 0) {
    for (const field of step.fields) {
      if (isLayoutElement(field.type as FormFieldType)) continue;

      if (step.type === FormStepType.CUSTOM) {
        if (field.visible === false) continue;
        if (field.visibleIf && !evaluateCondition(field.visibleIf)) continue;
      }

      if (!validateField(field)) {
        isValid = false;
      }
    }
  }

  if (step.type === FormStepType.TEMPLATE && step.templateType === TemplateStepType.SUMMARY) {
    return true;
  }

  return isValid;
}

function goToPreviousStep() {
  if (!isFirstStep.value) {
    currentStepIndex.value--;
  }
}

function goToNextStep() {
  if (!validateCurrentStep()) return;

  if (!isLastStep.value) {
    currentStepIndex.value++;
  }
}

function handleSubmit() {
  if (!validateCurrentStep()) return;

  if (props.previewMode) {
    return;
  }

  isSubmitting.value = true;
  emit('submit', { ...values.value });
  isSubmitting.value = false;
}

function handleValueUpdate(fieldId: string, value: unknown) {
  values.value[fieldId] = value;
  if (errors.value[fieldId]) {
    const { [fieldId]: _, ...rest } = errors.value;
    errors.value = rest;
  }
}
</script>

<template>
  <div class="space-y-6">
    <Alert v-if="previewMode" variant="default" class="bg-muted border-muted-foreground/20">
      <AlertDescription>
        {{ t('forms.render.previewModeBanner') }}
      </AlertDescription>
    </Alert>

    <div v-if="!hasSteps" class="text-muted-foreground py-12 text-center">
      {{ t('forms.render.noSteps') }}
    </div>

    <template v-else>
      <FormStepper
        v-if="visibleSteps.length > 1"
        :steps="visibleSteps"
        :current-step="currentStepIndex"
        :allow-navigation="schema?.settings?.allowStepNavigation"
        @update:current-step="currentStepIndex = $event"
      />

      <Card v-if="currentStep">
        <CardContent class="pt-6">
          <StepRenderer
            :step="currentStep"
            :schema="schema!"
            :values="values"
            :errors="errors"
            :disabled="isSubmitting"
            :preview-mode="previewMode"
            :calendar-form-id="calendarFormId"
            @update:value="handleValueUpdate"
          />
        </CardContent>
      </Card>

      <div class="flex justify-between">
        <Button
          type="button"
          variant="outline"
          :disabled="isFirstStep || isSubmitting"
          @click="goToPreviousStep"
        >
          <ChevronLeft class="mr-2 h-4 w-4" />
          {{ t('forms.render.navigation.previous') }}
        </Button>

        <Button v-if="!isLastStep" type="button" :disabled="isSubmitting" @click="goToNextStep">
          {{ t('forms.render.navigation.next') }}
          <ChevronRight class="ml-2 h-4 w-4" />
        </Button>

        <Button v-else type="button" :disabled="isSubmitting || previewMode" @click="handleSubmit">
          <Send class="mr-2 h-4 w-4" />
          {{
            previewMode
              ? t('forms.render.navigation.submitPreview')
              : t('forms.render.navigation.submit')
          }}
        </Button>
      </div>
    </template>
  </div>
</template>
