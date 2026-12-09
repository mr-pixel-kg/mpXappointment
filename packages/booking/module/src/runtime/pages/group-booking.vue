<script setup lang="ts">
import {
  computed,
  useAsyncData,
  useI18n,
  useRoute,
  useBooking,
  useFetchErrorMessage,
  useGroupBookingTitle,
  useSeoMeta,
} from '#imports';

const route = useRoute();
const { t } = useI18n();
const booking = useBooking();

const token = route.params.token as string;

const { error: fetchError } = await useAsyncData(`group-booking-${token}`, () =>
  booking.fetchGroup(token),
);

const fetchErrorMessage = useFetchErrorMessage(fetchError, 'publicBooking.group.notFound');

const groupTitle = useGroupBookingTitle(booking.groupData);
const participants = computed(() => booking.groupData.value?.members.map((member) => member.name));

useSeoMeta({
  title: () => groupTitle.value || t('publicBooking.title'),
  robots: 'noindex, nofollow',
});
</script>

<template>
  <main class="mx-auto max-w-3xl">
    <BookingError v-if="fetchError" :message="fetchErrorMessage" />

    <BookingSuccess
      v-else-if="booking.submissionResult.value"
      :calendar-name="booking.formData.value?.calendar.name"
      :is-confirmed="booking.isConfirmed.value"
      :participants="participants"
    />

    <template v-else-if="booking.formData.value && booking.groupData.value">
      <BookingGroupHeader :group="booking.groupData.value" />

      <BookingResumePrompt />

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
          :availability-source="booking.source.value ?? undefined"
          :disabled="booking.isSubmitting.value"
          :stepper="booking.formData.value.form.stepper"
          @submit="booking.submitBooking"
        />
      </section>
    </template>
  </main>
</template>
