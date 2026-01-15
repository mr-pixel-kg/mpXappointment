<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ChevronLeft, ChevronRight, Send } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  FormStepType,
  TemplateStepType,
  FormFieldType,
  type FormSchema,
  type FormField,
} from '@/types';
import { useConditions } from './useConditions';
import { EMAIL_REGEX, isLayoutElement } from './utils';
import FormStepper from './FormStepper.vue';
import StepRenderer from './StepRenderer.vue';

const props = defineProps<{
  schema: FormSchema | null;
  previewMode?: boolean;
  initialData?: Record<string, unknown>;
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

function validateCurrentStep(): boolean {
  errors.value = {};
  const step = currentStep.value;
  if (!step) return true;

  let isValid = true;

  if (step.type === FormStepType.CUSTOM && step.fields) {
    for (const field of step.fields) {
      if (isLayoutElement(field.type as FormFieldType)) continue;

      if (field.visible === false) continue;
      if (field.visibleIf && !evaluateCondition(field.visibleIf)) continue;

      const value = values.value[field.id];

      if (isFieldRequired(field)) {
        if (
          value === undefined ||
          value === null ||
          value === '' ||
          (Array.isArray(value) && value.length === 0)
        ) {
          errors.value[field.id] = t('forms.render.validation.required');
          isValid = false;
          continue;
        }
      }

      if (value === undefined || value === null || value === '') continue;

      if (typeof value === 'string' && field.validation) {
        if (field.validation.minLength && value.length < field.validation.minLength) {
          errors.value[field.id] = t('forms.render.validation.minLength', {
            min: field.validation.minLength,
          });
          isValid = false;
          continue;
        }
        if (field.validation.maxLength && value.length > field.validation.maxLength) {
          errors.value[field.id] = t('forms.render.validation.maxLength', {
            max: field.validation.maxLength,
          });
          isValid = false;
          continue;
        }
        if (field.validation.pattern) {
          const regex = new RegExp(field.validation.pattern);
          if (!regex.test(value)) {
            errors.value[field.id] =
              field.validation.customError || t('forms.render.validation.pattern');
            isValid = false;
            continue;
          }
        }
      }

      if (typeof value === 'number' && field.validation) {
        if (field.validation.min !== undefined && value < field.validation.min) {
          errors.value[field.id] = t('forms.render.validation.min', { min: field.validation.min });
          isValid = false;
          continue;
        }
        if (field.validation.max !== undefined && value > field.validation.max) {
          errors.value[field.id] = t('forms.render.validation.max', { max: field.validation.max });
          isValid = false;
          continue;
        }
      }

      if (field.type === FormFieldType.EMAIL && typeof value === 'string') {
        if (!EMAIL_REGEX.test(value)) {
          errors.value[field.id] = t('forms.render.validation.email');
          isValid = false;
        }
      }
    }
  }

  if (step.type === FormStepType.TEMPLATE) {
    if (step.templateType === TemplateStepType.DATE_TIME_SELECT) {
      if (!values.value.date) {
        errors.value.date = t('forms.render.validation.required');
        isValid = false;
      }
      if (!values.value.time) {
        errors.value.time = t('forms.render.validation.required');
        isValid = false;
      }
      if (!values.value.duration) {
        errors.value.duration = t('forms.render.validation.required');
        isValid = false;
      }
    }

    if (step.templateType === TemplateStepType.CONTACT_INFO) {
      if (!values.value.firstName) {
        errors.value.firstName = t('forms.render.validation.required');
        isValid = false;
      }
      if (!values.value.lastName) {
        errors.value.lastName = t('forms.render.validation.required');
        isValid = false;
      }
      if (!values.value.email) {
        errors.value.email = t('forms.render.validation.required');
        isValid = false;
      } else {
        if (!EMAIL_REGEX.test(values.value.email as string)) {
          errors.value.email = t('forms.render.validation.email');
          isValid = false;
        }
      }
    }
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
    delete errors.value[fieldId];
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
