<script setup lang="ts">
import { useAsyncData, useI18n, useRoute } from '#imports';
import { useBooking } from '../composables/useBooking';
import { useFetchErrorMessage } from '../composables/useFetchErrorMessage';
import { useBookingSeo } from '../composables/useBookingSeo';
const route = useRoute();
const { t } = useI18n();
const booking = useBooking();
const { orgSlug, calendarSlug, formSlug } = route.params as {
  orgSlug: string;
  calendarSlug: string;
  formSlug: string;
};

const { error: fetchError } = await useAsyncData(
  `booking-form-${orgSlug}-${calendarSlug}-${formSlug}`,
  () => booking.fetchForm(orgSlug, calendarSlug, formSlug),
);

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
