<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { ChevronLeft, ChevronRight, Send } from 'lucide-vue-next';
import { Button } from '~/components/ui/button';
import { Card, CardContent } from '~/components/ui/card';
import { Alert, AlertDescription } from '~/components/ui/alert';
import type { FormSchema } from '~/types';
import { useConditions } from './useConditions';
import { useFormValidation } from '~/composables/useFormValidation';
import FormStepper from './FormStepper.vue';
import StepRenderer from './StepRenderer.vue';

const props = defineProps<{
  schema: FormSchema | null;
  previewMode?: boolean;
  initialData?: Record<string, unknown>;
  calendarFormId?: string;
  stepper?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: Record<string, unknown>];
}>();

const { t } = useI18n();

const currentStepIndex = ref(0);
const values = ref<Record<string, unknown>>({});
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
    clearAllErrors();
  },
);

const valuesRef = computed(() => values.value);
const { evaluateCondition } = useConditions(valuesRef);
const { errors, validateStep, clearError, clearAllErrors } = useFormValidation(
  valuesRef,
  t,
  evaluateCondition,
);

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

function focusFirstFieldInStep() {
  const stepContainer = document.querySelector('[data-step-content]');
  const firstFocusable = stepContainer?.querySelector<HTMLElement>(
    'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])',
  );
  firstFocusable?.focus();
}

async function goToPreviousStep() {
  if (!isFirstStep.value) {
    currentStepIndex.value--;
    await nextTick();
    focusFirstFieldInStep();
  }
}

async function goToNextStep() {
  if (!currentStep.value || !validateStep(currentStep.value)) return;

  if (!isLastStep.value) {
    currentStepIndex.value++;
    await nextTick();
    focusFirstFieldInStep();
  }
}

function handleSubmit() {
  if (!currentStep.value || !validateStep(currentStep.value)) return;

  if (props.previewMode) {
    return;
  }

  isSubmitting.value = true;
  emit('submit', { ...values.value });
  isSubmitting.value = false;
}

function handleValueUpdate(fieldId: string, value: unknown) {
  values.value[fieldId] = value;
  clearError(fieldId);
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
        v-if="stepper !== false && visibleSteps.length > 1"
        :steps="visibleSteps"
        :current-step="currentStepIndex"
        :allow-navigation="schema?.settings?.allowStepNavigation"
        @update:current-step="currentStepIndex = $event"
      />

      <Card v-if="currentStep">
        <CardContent class="pt-6" data-step-content>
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
