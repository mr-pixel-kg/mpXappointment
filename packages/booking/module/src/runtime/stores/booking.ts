import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import type {} from 'pinia-plugin-persistedstate';
import {
  useI18n,
  useNuxtApp,
  useRuntimeConfig,
  useBookingApi,
  AppointmentStatus,
  computeSchemaHash,
  getErrorMessageKey,
  isRetryableError,
  type PublicBookingFormResponseDto,
  type PublicBookingSubmissionResponseDto,
  type ResolvedFieldOverrideDto,
  type FormSchema,
  type UserFacingError,
  type BookingDraftSnapshot,
  type BookingSource,
  type PublicBookingSubmitDto,
  type PublicGroupInfoDto,
} from '#imports';

export const useBookingStore = defineStore(
  'booking',
  () => {
    const { t } = useI18n();
    const nuxtApp = useNuxtApp();
    const config = useRuntimeConfig();
    const api = useBookingApi();

    const formData = ref<PublicBookingFormResponseDto | null>(null);
    const source = ref<BookingSource | null>(null);
    const groupData = ref<PublicGroupInfoDto | null>(null);
    const values = ref<Record<string, unknown>>({});
    const touchedFields = ref<Set<string>>(new Set());
    const currentStepIndex = ref(0);
    const isSubmitting = ref(false);
    const submitError = ref<UserFacingError | null>(null);
    const submissionResult = ref<PublicBookingSubmissionResponseDto | null>(null);
    const lastSubmittedData = ref<Record<string, unknown> | null>(null);

    const presetOverrides = ref<Record<string, ResolvedFieldOverrideDto>>({});
    const presetToken = ref<string | null>(null);
    const presetError = ref<string | null>(null);

    const draft = ref<BookingDraftSnapshot | null>(null);

    const formSchema = computed<FormSchema | null>(() => formData.value?.form.schema ?? null);
    const isConfirmed = computed(
      () => submissionResult.value?.status === AppointmentStatus.CONFIRMED,
    );
    const calendarFormId = computed(() => formData.value?.id);

    async function fetchForm(orgSlug: string, calendarSlug: string, formSlug: string) {
      const form = await api.getFormBySlug(orgSlug, calendarSlug, formSlug);
      formData.value = form;
      groupData.value = null;
      source.value = { kind: 'form', calendarFormId: form.id };
      return form;
    }

    async function fetchGroup(token: string) {
      const response = await api.getGroupByToken(token);
      formData.value = response;
      groupData.value = response.group;
      source.value = { kind: 'group', token: response.token || token };
      return response;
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
        presetError.value =
          e instanceof Error ? e.message : t('publicBooking.errors.presetInvalid');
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
        const payload: PublicBookingSubmitDto = {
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
        };
        const currentSource = source.value;
        submissionResult.value =
          currentSource?.kind === 'group'
            ? await api.submitGroup(currentSource.token, payload)
            : await api.submit(formData.value.id, payload);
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

    function isMeaningful(value: unknown): boolean {
      if (value === null || value === undefined) return false;
      if (typeof value === 'string' && value.trim() === '') return false;
      if (Array.isArray(value) && value.length === 0) return false;
      return true;
    }

    function pickUserValues(): Record<string, unknown> {
      const out: Record<string, unknown> = {};
      for (const fieldId of touchedFields.value) {
        if (isFieldLocked(fieldId)) continue;
        const value = values.value[fieldId];
        if (!isMeaningful(value)) continue;
        out[fieldId] = value;
      }
      return out;
    }

    function saveDraft(scope: string) {
      if (!formData.value || submissionResult.value || isSubmitting.value) return;
      const userValues = pickUserValues();
      if (Object.keys(userValues).length === 0) {
        draft.value = null;
        return;
      }
      draft.value = {
        schemaHash: computeSchemaHash(formSchema.value),
        scope,
        formId: formData.value.id,
        savedAt: Date.now(),
        values: userValues,
        currentStepIndex: currentStepIndex.value,
      };
    }

    function applyDraft(scope: string) {
      if (!formData.value || !draft.value) return;
      if (draft.value.scope !== scope) return;
      if (draft.value.formId !== formData.value.id) return;
      if (draft.value.schemaHash !== computeSchemaHash(formSchema.value)) return;

      for (const [fieldId, value] of Object.entries(draft.value.values)) {
        if (isFieldLocked(fieldId)) continue;
        values.value[fieldId] = value;
        touchedFields.value.add(fieldId);
      }

      const stepCount = formData.value.form.schema?.steps.length ?? 0;
      const maxIndex = Math.max(0, stepCount - 1);
      currentStepIndex.value = Math.min(Math.max(0, draft.value.currentStepIndex), maxIndex);
    }

    function clearDraft() {
      draft.value = null;
      const preserved: Record<string, unknown> = {};
      for (const [fieldId, override] of Object.entries(presetOverrides.value)) {
        if ('value' in override) preserved[fieldId] = override.value;
      }
      values.value = preserved;
      touchedFields.value = new Set();
      currentStepIndex.value = 0;
    }

    function updateValue(fieldId: string, value: unknown) {
      if (isFieldLocked(fieldId)) return;
      values.value[fieldId] = value;
      touchedFields.value.add(fieldId);
    }

    function forceSetValue(fieldId: string, value: unknown) {
      values.value[fieldId] = value;
    }

    function $reset() {
      formData.value = null;
      source.value = null;
      groupData.value = null;
      values.value = {};
      touchedFields.value = new Set();
      currentStepIndex.value = 0;
      isSubmitting.value = false;
      submitError.value = null;
      submissionResult.value = null;
      lastSubmittedData.value = null;
      presetOverrides.value = {};
      presetToken.value = null;
      presetError.value = null;
      draft.value = null;
    }

    return {
      formData,
      source,
      groupData,
      values,
      currentStepIndex,
      isSubmitting,
      submitError,
      submissionResult,
      lastSubmittedData,
      presetOverrides,
      presetToken,
      presetError,
      draft,
      formSchema,
      isConfirmed,
      calendarFormId,
      fetchForm,
      fetchGroup,
      applyPreset,
      isFieldLocked,
      forceSetValue,
      saveDraft,
      applyDraft,
      clearDraft,
      submitBooking,
      retrySubmit,
      updateValue,
      $reset,
    };
  },
  {
    persist: {
      pick: ['draft'],
    },
  },
);

export type BookingStore = ReturnType<typeof useBookingStore>;
