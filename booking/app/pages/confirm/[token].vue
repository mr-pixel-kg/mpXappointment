<script setup lang="ts">
import { ref, computed } from 'vue';
import { AlertCircle, CheckCircle2, Calendar, Clock } from 'lucide-vue-next';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert';
import { Button } from '~/components/ui/button';
import { AppointmentStatus } from '~/types';
import { BookingApiError, getErrorMessageKey, isRetryableError } from '~/lib/api-error';

const route = useRoute();
const { t } = useI18n();
const { getByConfirmationToken, confirmByToken } = useBookingApi();

const token = route.params.token as string;
const { formatDate, formatTime } = useFormatters();

const { data: appointment, error: fetchError } = await useAsyncData(`confirm-${token}`, () =>
  getByConfirmationToken(token),
);

const isConfirming = ref(false);
const isConfirmed = ref(false);
const confirmError = ref<{ message: string; retryable: boolean } | null>(null);

const alreadyConfirmed = computed(() => appointment.value?.status === AppointmentStatus.CONFIRMED);
const isCancelled = computed(() => appointment.value?.status === AppointmentStatus.CANCELLED);

const fetchErrorMessage = computed(() => {
  if (!fetchError.value) return '';
  const cause = fetchError.value.cause ?? fetchError.value;
  if (cause instanceof BookingApiError) {
    if (cause.statusCode === 404) return t('publicBooking.confirm.expired');
    return t(getErrorMessageKey(cause));
  }
  return t('publicBooking.errors.networkError');
});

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
    <Alert v-if="fetchError && !appointment" variant="destructive">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>{{ t('publicBooking.errorTitle') }}</AlertTitle>
      <AlertDescription>{{ fetchErrorMessage }}</AlertDescription>
    </Alert>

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
          <Calendar v-else class="text-primary h-8 w-8" />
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
        <div class="space-y-3 rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <Calendar class="text-muted-foreground h-4 w-4" />
            <span class="font-medium">{{ appointment.calendarName }}</span>
          </div>
          <div class="flex items-center gap-2">
            <Clock class="text-muted-foreground h-4 w-4" />
            <div class="text-sm">
              <div>{{ formatDate(appointment.start) }}</div>
              <div class="text-muted-foreground">
                {{ formatTime(appointment.start) }} - {{ formatTime(appointment.end) }}
              </div>
            </div>
          </div>
        </div>

        <Alert v-if="confirmError" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertDescription class="flex items-center justify-between">
            <span>{{ confirmError.message }}</span>
            <Button
              v-if="confirmError.retryable"
              variant="outline"
              size="sm"
              @click="confirmAppointment"
            >
              {{ t('error.retry') }}
            </Button>
          </AlertDescription>
        </Alert>

        <Button
          v-if="!isConfirmed && !alreadyConfirmed && !isCancelled"
          class="w-full"
          size="lg"
          :disabled="isConfirming"
          @click="confirmAppointment"
        >
          <template v-if="isConfirming">
            <div class="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white" />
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
