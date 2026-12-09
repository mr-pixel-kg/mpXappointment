<script setup lang="ts">
import {
  useAsyncData,
  useI18n,
  useRoute,
  useRuntimeConfig,
  useBooking,
  useFetchErrorMessage,
  useEmbedMessaging,
  definePageMeta,
  watch,
  useCanonicalBookingRedirect,
} from '#imports';

definePageMeta({ layout: 'embed' as unknown as 'default' });

const route = useRoute();
const { t, setLocale } = useI18n();
const booking = useBooking();
const config = useRuntimeConfig();
const configuredOrgSlug = config.public.organizationSlug as string;
const { postToParent, onParentMessage, applyTheme } = useEmbedMessaging();

const orgSlug = configuredOrgSlug || (route.params.orgSlug as string);
const calendarSlug = route.params.calendarSlug as string;
const formSlug = route.params.formSlug as string;

const hideHeader = route.query.hideHeader === 'true';
const isTransparent = route.query.transparent === 'true';
const redirectUrl = route.query.redirectUrl as string | undefined;

function queryString(key: string): string | undefined {
  const val = route.query[key];
  if (Array.isArray(val)) return val[0] ?? undefined;
  return val ?? undefined;
}

function decodeBase64Json(encoded: string | undefined): Record<string, unknown> | undefined {
  if (!encoded) return undefined;
  try {
    return JSON.parse(atob(encoded));
  } catch {
    return undefined;
  }
}

const prefillData = decodeBase64Json(queryString('prefill'));
const themeData = decodeBase64Json(queryString('theme'));
const localeParam = queryString('locale');

if (import.meta.client) {
  if (themeData) {
    applyTheme(themeData as Parameters<typeof applyTheme>[0]);
  }
  if (isTransparent) {
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
  }
  if (localeParam && (localeParam === 'en' || localeParam === 'de')) {
    setLocale(localeParam);
  }
}

const redirectToCanonical = useCanonicalBookingRedirect();

const { data: fetchedForm, error: fetchError } = await useAsyncData(
  `embed-form-${orgSlug}-${calendarSlug}-${formSlug}`,
  async () => {
    const form = await booking.fetchForm(orgSlug, calendarSlug, formSlug);

    const rawPreset = route.query.preset;
    const presetToken = Array.isArray(rawPreset) ? rawPreset[0] : (rawPreset ?? undefined);
    if (presetToken) {
      await booking.applyPreset(presetToken);
    }

    if (prefillData) {
      const toSnakeCase = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
      for (const [key, value] of Object.entries(prefillData)) {
        booking.updateValue(toSnakeCase(key), value);
      }
    }

    return form;
  },
);

await redirectToCanonical(fetchedForm.value);

const fetchErrorMessage = useFetchErrorMessage(fetchError, 'publicBooking.notFound');

watch(
  () => booking.currentStepIndex.value,
  (stepIndex) => {
    const step = booking.visibleSteps.value[stepIndex];
    postToParent('step-changed', {
      stepIndex,
      stepTitle: step?.title ?? '',
      totalSteps: booking.visibleSteps.value.length,
    });
  },
);

watch(
  () => booking.submissionResult.value,
  (result) => {
    if (result) {
      postToParent('booked', {
        appointmentId: result.appointmentId,
        status: result.status,
      });

      if (redirectUrl) {
        const resolvedUrl = redirectUrl
          .replace('{appointmentId}', result.appointmentId ?? '')
          .replace('{status}', result.status ?? '');
        postToParent('redirect', { url: resolvedUrl });
      }
    }
  },
);

watch(
  () => booking.submitError.value,
  (error) => {
    if (error) {
      postToParent('error', {
        message: error.message,
        retryable: error.retryable,
      });
    }
  },
);

onParentMessage('close', () => {
  postToParent('close-request');
});

function handleSubmit(data: Record<string, unknown>) {
  postToParent('form-started');
  booking.submitBooking(data);
}
</script>

<template>
  <main class="mx-auto max-w-3xl px-4 py-8">
    <BookingError v-if="fetchError" :message="fetchErrorMessage" />

    <BookingSuccess
      v-else-if="booking.submissionResult.value"
      :calendar-name="booking.formData.value?.calendar.name"
      :is-confirmed="booking.isConfirmed.value"
    />

    <template v-else-if="booking.formData.value">
      <BookingHeader v-if="!hideHeader" :calendar="booking.formData.value.calendar" />

      <BookingError v-if="booking.presetError.value" :message="booking.presetError.value" />

      <BookingError
        v-if="booking.submitError.value"
        :message="booking.submitError.value.message"
        :retryable="booking.submitError.value.retryable"
        @retry="booking.retrySubmit"
      />

      <section :aria-label="t('publicBooking.title')">
        <FormRenderer
          :schema="booking.formSchema.value"
          :calendar-form-id="booking.calendarFormId.value"
          :disabled="booking.isSubmitting.value"
          :stepper="booking.formData.value.form.stepper"
          @submit="handleSubmit"
        />
      </section>
    </template>
  </main>
</template>
