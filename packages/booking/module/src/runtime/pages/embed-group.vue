<script setup lang="ts">
import {
  computed,
  useAsyncData,
  useI18n,
  useRoute,
  useBooking,
  useEmbedBooking,
  useFetchErrorMessage,
  useGroupBookingTitle,
  useSeoMeta,
  definePageMeta,
} from '#imports';

definePageMeta({ layout: 'embed' as unknown as 'default' });

const route = useRoute();
const { t } = useI18n();
const booking = useBooking();
const { hideHeader, applyPrefill, handleSubmit } = useEmbedBooking(booking);

const token = route.params.token as string;

const { error: fetchError } = await useAsyncData(`embed-group-booking-${token}`, async () => {
  const group = await booking.fetchGroup(token);
  applyPrefill();
  return group;
});

const fetchErrorMessage = useFetchErrorMessage(fetchError, 'publicBooking.group.notFound');

const groupTitle = useGroupBookingTitle(booking.groupData);
const participants = computed(() => booking.groupData.value?.members.map((member) => member.name));

useSeoMeta({
  title: () => groupTitle.value || t('publicBooking.title'),
  robots: 'noindex, nofollow',
});
</script>

<template>
  <main class="mx-auto max-w-3xl px-4 py-8">
    <BookingError v-if="fetchError" :message="fetchErrorMessage" />

    <BookingSuccess
      v-else-if="booking.submissionResult.value"
      :calendar-name="booking.formData.value?.calendar.name"
      :is-confirmed="booking.isConfirmed.value"
      :participants="participants"
    />

    <template v-else-if="booking.formData.value && booking.groupData.value">
      <BookingGroupHeader v-if="!hideHeader" :group="booking.groupData.value" />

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
          @submit="handleSubmit"
        />
      </section>
    </template>
  </main>
</template>
