<script setup lang="ts">
import {
  useAsyncData,
  useI18n,
  useRoute,
  useRuntimeConfig,
  useBooking,
  useFetchErrorMessage,
  useBookingSeo,
  useCanonicalBookingRedirect,
} from '#imports';
const route = useRoute();
const { t } = useI18n();
const booking = useBooking();
const config = useRuntimeConfig();
const configuredOrgSlug = config.public.organizationSlug as string;

const orgSlug = configuredOrgSlug || (route.params.orgSlug as string);
const calendarSlug = route.params.calendarSlug as string;
const formSlug = route.params.formSlug as string;

const redirectToCanonical = useCanonicalBookingRedirect();

const { data: fetchedForm, error: fetchError } = await useAsyncData(
  `booking-form-${orgSlug}-${calendarSlug}-${formSlug}`,
  async () => {
    const form = await booking.fetchForm(orgSlug, calendarSlug, formSlug);

    const rawPreset = route.query.preset;
    const presetToken = Array.isArray(rawPreset) ? rawPreset[0] : (rawPreset ?? undefined);
    if (presetToken) {
      await booking.applyPreset(presetToken);
    }

    return form;
  },
);

await redirectToCanonical(fetchedForm.value);

const fetchErrorMessage = useFetchErrorMessage(fetchError, 'publicBooking.notFound');

useBookingSeo({ formData: booking.formData, orgSlug, calendarSlug, formSlug });
</script>

<template>
  <main class="mx-auto max-w-3xl">
    <BookingError v-if="fetchError" :message="fetchErrorMessage" />

    <BookingSuccess
      v-else-if="booking.submissionResult.value"
      :calendar-name="booking.formData.value?.calendar.name"
      :is-confirmed="booking.isConfirmed.value"
    />

    <template v-else-if="booking.formData.value">
      <BookingHeader :calendar="booking.formData.value.calendar" />

      <BookingResumePrompt />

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
          @submit="booking.submitBooking"
        />
      </section>
    </template>
  </main>
</template>
