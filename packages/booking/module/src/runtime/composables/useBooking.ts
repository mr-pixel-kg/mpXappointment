import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useI18n, useBookingStore, useConditions, useFormValidation } from '#imports';

export function useBooking() {
  const store = useBookingStore();
  const { t } = useI18n();
  const { evaluateCondition } = useConditions(computed(() => store.values));
  const { errors, validateStep, validateField, clearError, clearAllErrors } = useFormValidation(
    computed(() => store.values),
    t,
    evaluateCondition,
  );

  const visibleSteps = computed(() => {
    if (!store.formSchema?.steps) return [];
    return store.formSchema.steps.filter((step) => {
      if (step.visibleIf) return evaluateCondition(step.visibleIf);
      return true;
    });
  });

  const currentStep = computed(() => visibleSteps.value[store.currentStepIndex] || null);
  const isFirstStep = computed(() => store.currentStepIndex === 0);
  const isLastStep = computed(() => store.currentStepIndex === visibleSteps.value.length - 1);

  return {
    ...storeToRefs(store),
    errors,
    visibleSteps,
    currentStep,
    isFirstStep,
    isLastStep,
    validateStep,
    validateField,
    clearError,
    clearAllErrors,
    updateValue: store.updateValue,
    submitBooking: store.submitBooking,
    retrySubmit: store.retrySubmit,
    fetchForm: store.fetchForm,
    fetchGroup: store.fetchGroup,
    applyPreset: store.applyPreset,
    isFieldLocked: store.isFieldLocked,
    forceSetValue: store.forceSetValue,
    reset: store.$reset,
  };
}
