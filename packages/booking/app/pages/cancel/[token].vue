<script setup lang="ts">
import { ref, computed } from 'vue';
import { AlertCircle, XCircle, Calendar, Clock, AlertTriangle } from 'lucide-vue-next';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert';
import { Button } from '~/components/ui/button';
import { Textarea } from '~/components/ui/textarea';
import { Label } from '~/components/ui/label';
import { AppointmentStatus } from '~/types';
import { BookingApiError, getErrorMessageKey, isRetryableError } from '~/lib/api-error';

const route = useRoute();
const { t } = useI18n();
const { getByCancellationToken, cancelByToken } = useBookingApi();

const token = route.params.token as string;
const { formatDate, formatTime } = useFormatters();

const { data: appointment, error: fetchError } = await useAsyncData(`cancel-${token}`, () =>
  getByCancellationToken(token),
);

const isCancelling = ref(false);
const isCancelled = ref(false);
const cancelError = ref<{ message: string; retryable: boolean } | null>(null);
const reason = ref('');

const alreadyCancelled = computed(() => appointment.value?.status === AppointmentStatus.CANCELLED);

const fetchErrorMessage = computed(() => {
  if (!fetchError.value) return '';
  const cause = fetchError.value.cause ?? fetchError.value;
  if (cause instanceof BookingApiError) {
    if (cause.statusCode === 404) return t('publicBooking.cancel.expired');
    return t(getErrorMessageKey(cause));
  }
  return t('publicBooking.errors.networkError');
});

useSeoMeta({
  title: t('publicBooking.cancel.title'),
  robots: 'noindex, nofollow',
});

async function cancelAppointment() {
  if (!token) return;

  isCancelling.value = true;
  cancelError.value = null;

  try {
    await cancelByToken(token, reason.value ? { reason: reason.value } : undefined);
    isCancelled.value = true;
    if (appointment.value) {
      appointment.value.status = AppointmentStatus.CANCELLED;
    }
  } catch (error) {
    cancelError.value = {
      message: t(getErrorMessageKey(error)),
      retryable: isRetryableError(error),
    };
  } finally {
    isCancelling.value = false;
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
          :class="isCancelled || alreadyCancelled ? 'bg-muted' : 'bg-destructive/10'"
        >
          <XCircle v-if="isCancelled || alreadyCancelled" class="text-muted-foreground h-8 w-8" />
          <AlertTriangle v-else class="text-destructive h-8 w-8" />
        </div>
        <CardTitle class="text-2xl">
          <template v-if="isCancelled">
            {{ t('publicBooking.cancel.success') }}
          </template>
          <template v-else-if="alreadyCancelled">
            {{ t('publicBooking.cancel.alreadyCancelled') }}
          </template>
          <template v-else>
            {{ t('publicBooking.cancel.title') }}
          </template>
        </CardTitle>
        <CardDescription v-if="!isCancelled && !alreadyCancelled">
          {{ t('publicBooking.cancel.warning') }}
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

        <div v-if="!isCancelled && !alreadyCancelled" class="space-y-2">
          <Label for="reason">{{ t('publicBooking.cancel.reasonLabel') }}</Label>
          <Textarea
            id="reason"
            v-model="reason"
            :placeholder="t('publicBooking.cancel.reasonPlaceholder')"
            rows="3"
          />
        </div>

        <Alert v-if="cancelError" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertDescription class="flex items-center justify-between">
            <span>{{ cancelError.message }}</span>
            <Button
              v-if="cancelError.retryable"
              variant="outline"
              size="sm"
              @click="cancelAppointment"
            >
              {{ t('error.retry') }}
            </Button>
          </AlertDescription>
        </Alert>

        <Button
          v-if="!isCancelled && !alreadyCancelled"
          class="w-full"
          size="lg"
          variant="destructive"
          :disabled="isCancelling"
          @click="cancelAppointment"
        >
          <template v-if="isCancelling">
            <div class="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white" />
            {{ t('publicBooking.cancel.cancelling') }}
          </template>
          <template v-else>
            {{ t('publicBooking.cancel.button') }}
          </template>
        </Button>
      </CardContent>
    </Card>
  </div>
</template>
