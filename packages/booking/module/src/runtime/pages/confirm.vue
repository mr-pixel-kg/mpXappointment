<script setup lang="ts">
import {
  AppointmentStatus,
  computed,
  getErrorMessageKey,
  isRetryableError,
  ref,
  useAsyncData,
  useBookingApi,
  useFetchErrorMessage,
  useI18n,
  useRoute,
  useSeoMeta,
  type UserFacingError,
} from '#imports';
import { AlertCircle, CheckCircle2, Calendar as CalendarIcon } from 'lucide-vue-next';

const route = useRoute();
const { t } = useI18n();
const { getByConfirmationToken, confirmByToken } = useBookingApi();

const token = route.params.token as string;

const { data: appointment, error: fetchError } = await useAsyncData(`confirm-${token}`, () =>
  getByConfirmationToken(token),
);

const isConfirming = ref(false);
const isConfirmed = ref(false);
const confirmError = ref<UserFacingError | null>(null);

const alreadyConfirmed = computed(() => appointment.value?.status === AppointmentStatus.CONFIRMED);
const isCancelled = computed(() => appointment.value?.status === AppointmentStatus.CANCELLED);

const fetchErrorMessage = useFetchErrorMessage(fetchError, 'publicBooking.confirm.expired');

useSeoMeta({
  title: t('publicBooking.confirm.title'),
  robots: 'noindex, nofollow',
});

async function confirmAppointment() {
  if (!token) return;

  isConfirming.value = true;
  confirmError.value = null;

  try {
    await confirmByToken(token);
    isConfirmed.value = true;
    if (appointment.value) {
      appointment.value.status = AppointmentStatus.CONFIRMED;
    }
  } catch (error) {
    confirmError.value = {
      message: t(getErrorMessageKey(error)),
      retryable: isRetryableError(error),
    };
  } finally {
    isConfirming.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-lg">
    <BookingError v-if="fetchError && !appointment" :message="fetchErrorMessage" />

    <Card v-else-if="appointment">
      <CardHeader class="text-center">
        <div
          class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
          :class="
            isConfirmed || alreadyConfirmed
              ? 'bg-green-100 dark:bg-green-900/20'
              : isCancelled
                ? 'bg-destructive/10'
                : 'bg-primary/10'
          "
        >
          <CheckCircle2
            v-if="isConfirmed || alreadyConfirmed"
            class="h-8 w-8 text-green-600 dark:text-green-400"
          />
          <AlertCircle v-else-if="isCancelled" class="text-destructive h-8 w-8" />
          <CalendarIcon v-else class="text-primary h-8 w-8" />
        </div>
        <CardTitle class="text-2xl">
          <template v-if="isConfirmed">
            {{ t('publicBooking.confirm.success') }}
          </template>
          <template v-else-if="alreadyConfirmed">
            {{ t('publicBooking.confirm.alreadyConfirmed') }}
          </template>
          <template v-else-if="isCancelled">
            {{ t('publicBooking.confirm.cancelled') }}
          </template>
          <template v-else>
            {{ t('publicBooking.confirm.title') }}
          </template>
        </CardTitle>
        <CardDescription v-if="!isConfirmed && !alreadyConfirmed && !isCancelled">
          {{ t('publicBooking.confirm.description') }}
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <AppointmentDetails
          :calendar-name="appointment.calendarName"
          :start="appointment.start"
          :end="appointment.end"
          :time-kind="appointment.timeKind"
          :start-date="appointment.startDate"
          :end-date="appointment.endDate"
          :participants="appointment.group?.memberNames"
        />

        <BookingError
          v-if="confirmError"
          :message="confirmError.message"
          :retryable="confirmError.retryable"
          @retry="confirmAppointment"
        />

        <Button
          v-if="!isConfirmed && !alreadyConfirmed && !isCancelled"
          class="w-full"
          size="lg"
          :disabled="isConfirming"
          @click="confirmAppointment"
        >
          <template v-if="isConfirming">
            <div
              class="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white"
              aria-hidden="true"
            />
            {{ t('publicBooking.confirm.confirming') }}
          </template>
          <template v-else>
            {{ t('publicBooking.confirm.button') }}
          </template>
        </Button>
      </CardContent>
    </Card>
  </div>
</template>
