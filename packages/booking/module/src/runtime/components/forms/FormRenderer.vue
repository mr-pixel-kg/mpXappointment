<script setup lang="ts">
import {
  computed,
  nextTick,
  ref,
  useBooking,
  useConditions,
  useFormValidation,
  useI18n,
  useNuxtApp,
  watch,
  type BookingSource,
  type FormSchema,
  type FormStep,
} from '#imports';
import { ChevronLeft, ChevronRight, Send } from 'lucide-vue-next';

const props = defineProps<{
  schema: FormSchema | null;
  previewMode?: boolean;
  initialData?: Record<string, unknown>;
  calendarFormId?: string;
  availabilitySource?: BookingSource;
  stepper?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  submit: [data: Record<string, unknown>];
}>();

const { t } = useI18n();
const nuxtApp = useNuxtApp();

const booking = props.previewMode ? null : useBooking();

const localValues = ref<Record<string, unknown>>({});
const localStepIndex = ref(0);

const values = computed({
  get: () => (booking ? booking.values.value : localValues.value),
  set: (val) => {
    if (booking) {
      Object.entries(val).forEach(([k, v]) => booking.updateValue(k, v));
    } else {
      localValues.value = val;
    }
  },
});

const currentStepIndex = computed({
  get: () => (booking ? booking.currentStepIndex.value : localStepIndex.value),
  set: (val) => {
    if (booking) {
      booking.currentStepIndex.value = val;
    } else {
      localStepIndex.value = val;
    }
  },
});

watch(
  () => props.initialData,
  (data) => {
    if (data) {
      if (booking) {
        Object.entries(data).forEach(([k, v]) => booking.updateValue(k, v));
      } else {
        localValues.value = { ...data };
      }
    }
  },
  { immediate: true },
);

const valuesRef = computed(() => values.value);

const previewConditions = props.previewMode ? useConditions(valuesRef) : null;

const previewValidation = props.previewMode
  ? useFormValidation(valuesRef, t, previewConditions!.evaluateCondition)
  : null;

function evaluateCondition(
  condition: Parameters<ReturnType<typeof useConditions>['evaluateCondition']>[0],
) {
  if (previewConditions) return previewConditions.evaluateCondition(condition);
  return true;
}

const errors = computed(() =>
  booking ? booking.errors.value : (previewValidation?.errors.value ?? {}),
);

function validateStep(step: FormStep) {
  return booking ? booking.validateStep(step) : (previewValidation?.validateStep(step) ?? true);
}

function clearError(fieldId: string) {
  if (booking) booking.clearError(fieldId);
  else previewValidation?.clearError(fieldId);
}

function clearAllErrors() {
  if (booking) booking.clearAllErrors();
  else previewValidation?.clearAllErrors();
}

watch(
  () => props.schema,
  (next, prev) => {
    if (prev) {
      currentStepIndex.value = 0;
    }
    clearAllErrors();
  },
);

const visibleSteps = computed(() => {
  if (booking) return booking.visibleSteps.value;
  if (!props.schema?.steps) return [];
  return props.schema.steps.filter((step) => {
    if (step.visibleIf) return evaluateCondition(step.visibleIf);
    return true;
  });
});

const currentStep = computed(() => {
  if (booking) return booking.currentStep.value;
  return visibleSteps.value[currentStepIndex.value] || null;
});

const isFirstStep = computed(() => {
  if (booking) return booking.isFirstStep.value;
  return currentStepIndex.value === 0;
});

const isLastStep = computed(() => {
  if (booking) return booking.isLastStep.value;
  return currentStepIndex.value === visibleSteps.value.length - 1;
});

const hasSteps = computed(() => visibleSteps.value.length > 0);

function focusFirstFieldInStep() {
  if (!import.meta.client) return;
  const stepContainer = document.querySelector('[data-step-content]');
  const firstFocusable = stepContainer?.querySelector<HTMLElement>(
    'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])',
  );
  firstFocusable?.focus();
}

async function goToPreviousStep() {
  if (!isFirstStep.value) {
    const from = currentStepIndex.value;
    currentStepIndex.value--;
    await nuxtApp.callHook('booking:step-change', {
      from,
      to: currentStepIndex.value,
      step: currentStep.value,
    });
    await nextTick();
    focusFirstFieldInStep();
  }
}

async function goToNextStep() {
  if (!currentStep.value) return;

  if (!validateStep(currentStep.value)) {
    await nuxtApp.callHook('booking:validation-error', {
      stepId: currentStep.value.id,
      errors: { ...errors.value },
    });
    return;
  }

  if (!isLastStep.value) {
    const from = currentStepIndex.value;
    currentStepIndex.value++;
    await nuxtApp.callHook('booking:step-change', {
      from,
      to: currentStepIndex.value,
      step: currentStep.value,
    });
    await nextTick();
    focusFirstFieldInStep();
  }
}

async function handleSubmit() {
  if (!currentStep.value) return;

  if (!validateStep(currentStep.value)) {
    await nuxtApp.callHook('booking:validation-error', {
      stepId: currentStep.value.id,
      errors: { ...errors.value },
    });
    return;
  }

  if (props.previewMode) return;

  emit('submit', { ...values.value });
}

function handleValueUpdate(fieldId: string, value: unknown) {
  if (booking) {
    booking.updateValue(fieldId, value);
  } else {
    localValues.value[fieldId] = value;
  }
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

      <ClientOnly>
        <div class="space-y-6">
          <Card v-if="currentStep">
            <CardContent class="pt-6" data-step-content>
              <StepRenderer
                :step="currentStep"
                :schema="schema!"
                :values="values"
                :errors="errors"
                :disabled="disabled"
                :preview-mode="previewMode"
                :calendar-form-id="calendarFormId"
                :availability-source="availabilitySource"
                @update:value="handleValueUpdate"
              />
            </CardContent>
          </Card>

          <div class="flex justify-between">
            <Button
              type="button"
              variant="outline"
              :disabled="isFirstStep || disabled"
              @click="goToPreviousStep"
            >
              <ChevronLeft class="mr-2 h-4 w-4" />
              {{ t('forms.render.navigation.previous') }}
            </Button>

            <Button v-if="!isLastStep" type="button" :disabled="disabled" @click="goToNextStep">
              {{ t('forms.render.navigation.next') }}
              <ChevronRight class="ml-2 h-4 w-4" />
            </Button>

            <Button v-else type="button" :disabled="disabled || previewMode" @click="handleSubmit">
              <Send class="mr-2 h-4 w-4" />
              {{
                previewMode
                  ? t('forms.render.navigation.submitPreview')
                  : t('forms.render.navigation.submit')
              }}
            </Button>
          </div>
        </div>

        <template #fallback>
          <div class="space-y-6">
            <Skeleton class="h-96 w-full" />
            <Skeleton class="h-10 w-full" />
          </div>
        </template>
      </ClientOnly>
    </template>
  </div>
</template>
