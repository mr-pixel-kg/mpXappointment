import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import {
  useI18n,
  useNuxtApp,
  useRuntimeConfig,
  useBookingApi,
  AppointmentStatus,
  getErrorMessageKey,
  isRetryableError,
  type PublicBookingFormResponseDto,
  type PublicBookingSubmissionResponseDto,
  type ResolvedFieldOverrideDto,
  type FormSchema,
  type UserFacingError,
} from '#imports';

export const useBookingStore = defineStore('booking', () => {
  const { t } = useI18n();
  const nuxtApp = useNuxtApp();
  const config = useRuntimeConfig();
  const api = useBookingApi();

  const formData = ref<PublicBookingFormResponseDto | null>(null);
  const values = ref<Record<string, unknown>>({});
  const currentStepIndex = ref(0);
  const isSubmitting = ref(false);
  const submitError = ref<UserFacingError | null>(null);
  const submissionResult = ref<PublicBookingSubmissionResponseDto | null>(null);
  const lastSubmittedData = ref<Record<string, unknown> | null>(null);

  const presetOverrides = ref<Record<string, ResolvedFieldOverrideDto>>({});
  const presetToken = ref<string | null>(null);
  const presetError = ref<string | null>(null);

  const formSchema = computed<FormSchema | null>(() => formData.value?.form.schema ?? null);
  const isConfirmed = computed(
    () => submissionResult.value?.status === AppointmentStatus.CONFIRMED,
  );
  const calendarFormId = computed(() => formData.value?.id);

  async function fetchForm(orgSlug: string, calendarSlug: string, formSlug: string) {
    formData.value = await api.getFormBySlug(orgSlug, calendarSlug, formSlug);
    return formData.value;
  }

  async function applyPreset(token: string) {
    presetError.value = null;
    try {
      const resolved = await api.resolvePreset(token);
      const overrides: Record<string, ResolvedFieldOverrideDto> = {};
      for (const field of resolved.fields) {
        overrides[field.fieldId] = field;
        if ('value' in field) {
          values.value[field.fieldId] = field.value;
        }
      }
      presetOverrides.value = overrides;
      presetToken.value = token;
    } catch (e) {
      presetOverrides.value = {};
      presetToken.value = null;
      presetError.value = e instanceof Error ? e.message : t('publicBooking.errors.presetInvalid');
    }
  }

  function isFieldLocked(fieldId: string): boolean {
    return presetOverrides.value[fieldId]?.isLocked === true;
  }

  async function submitBooking(data: Record<string, unknown>) {
    if (!formData.value) return;

    let cancelled = false;
    await nuxtApp.callHook('booking:before-submit', {
      data,
      cancel: () => {
        cancelled = true;
      },
    });
    if (cancelled) return;

    lastSubmittedData.value = data;
    isSubmitting.value = true;
    submitError.value = null;

    try {
      const bookingInstanceId = config.public.bookingInstanceId as string;
      submissionResult.value = await api.submit(formData.value.id, {
        data,
        metadata: import.meta.client
          ? {
              locale: navigator.language,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              referrer: document.referrer || undefined,
              ...(bookingInstanceId ? { bookingInstanceId } : {}),
              ...(presetToken.value ? { presetToken: presetToken.value } : {}),
            }
          : {
              ...(bookingInstanceId ? { bookingInstanceId } : {}),
              ...(presetToken.value ? { presetToken: presetToken.value } : {}),
            },
      });
      await nuxtApp.callHook('booking:after-submit', {
        result: submissionResult.value,
      });
    } catch (e) {
      const retryable = isRetryableError(e);
      submitError.value = {
        message: t(getErrorMessageKey(e)),
        retryable,
      };
      await nuxtApp.callHook('booking:submit-error', {
        error: e,
        retryable,
      });
    } finally {
      isSubmitting.value = false;
    }
  }

  function retrySubmit() {
    if (lastSubmittedData.value) submitBooking(lastSubmittedData.value);
  }

  function updateValue(fieldId: string, value: unknown) {
    if (isFieldLocked(fieldId)) return;
    values.value[fieldId] = value;
  }

  function forceSetValue(fieldId: string, value: unknown) {
    values.value[fieldId] = value;
  }

  function $reset() {
    formData.value = null;
    values.value = {};
    currentStepIndex.value = 0;
    isSubmitting.value = false;
    submitError.value = null;
    submissionResult.value = null;
    lastSubmittedData.value = null;
    presetOverrides.value = {};
    presetToken.value = null;
    presetError.value = null;
  }

  return {
    formData,
    values,
    currentStepIndex,
    isSubmitting,
    submitError,
    submissionResult,
    lastSubmittedData,
    presetOverrides,
    presetToken,
    presetError,
    formSchema,
    isConfirmed,
    calendarFormId,
    fetchForm,
    applyPreset,
    isFieldLocked,
    forceSetValue,
    submitBooking,
    retrySubmit,
    updateValue,
    $reset,
  };
});

export type BookingStore = ReturnType<typeof useBookingStore>;
