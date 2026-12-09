<script setup lang="ts">
import {
  AppointmentStatus,
  computed,
  getErrorMessageKey,
  isRetryableError,
  onMounted,
  onUnmounted,
  ref,
  useAsyncData,
  useBookingApi,
  useFetchErrorMessage,
  useI18n,
  useRoute,
  useSeoMeta,
  type UserFacingError,
} from '#imports';
import { AlertTriangle, XCircle } from 'lucide-vue-next';
const route = useRoute();
const { t } = useI18n();
const { getByCancellationToken, cancelByToken } = useBookingApi();
const token = route.params.token as string;
const { data: appointment, error: fetchError } = await useAsyncData(`cancel-${token}`, () =>
  getByCancellationToken(token),
);

const isCancelling = ref(false);
const isCancelled = ref(false);
const cancelError = ref<UserFacingError | null>(null);
const reason = ref('');

const alreadyCancelled = computed(() => appointment.value?.status === AppointmentStatus.CANCELLED);

const policy = computed(() => appointment.value?.policy ?? null);

const cancellationDisallowed = computed(() => policy.value?.allowCancellation === false);

const now = ref(Date.now());
onMounted(() => {
  const timer = setInterval(() => {
    now.value = Date.now();
  }, 10_000);
  onUnmounted(() => clearInterval(timer));
});

const cutoffPassed = computed(() => {
  const p = policy.value;
  const appt = appointment.value;
  if (!p || !appt || p.cancellationCutoffMin === null) return false;
  const cutoffMs = p.cancellationCutoffMin * 60_000;
  return new Date(appt.start).getTime() - now.value < cutoffMs;
});

const cancellationBlocked = computed(() => cancellationDisallowed.value || cutoffPassed.value);

const cancellationBlockedMessage = computed(() => {
  if (cancellationDisallowed.value) return t('publicBooking.cancel.notAllowed');
  if (cutoffPassed.value) return t('publicBooking.cancel.cutoffPassed');
  return '';
});

const fetchErrorMessage = useFetchErrorMessage(fetchError, 'publicBooking.cancel.expired');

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
    <BookingError v-if="fetchError && !appointment" :message="fetchErrorMessage" />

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
        <AppointmentDetails
          :calendar-name="appointment.calendarName"
          :start="appointment.start"
          :end="appointment.end"
          :time-kind="appointment.timeKind"
          :start-date="appointment.startDate"
          :end-date="appointment.endDate"
          :participants="appointment.group?.memberNames"
        />

        <div v-if="!isCancelled && !alreadyCancelled && !cancellationBlocked" class="space-y-2">
          <Label for="reason">{{ t('publicBooking.cancel.reasonLabel') }}</Label>
          <Textarea
            id="reason"
            v-model="reason"
            :placeholder="t('publicBooking.cancel.reasonPlaceholder')"
            rows="3"
          />
        </div>

        <BookingError
          v-if="!isCancelled && !alreadyCancelled && cancellationBlocked"
          :message="cancellationBlockedMessage"
        />

        <BookingError
          v-if="cancelError"
          :message="cancelError.message"
          :retryable="cancelError.retryable"
          @retry="cancelAppointment"
        />

        <Button
          v-if="!isCancelled && !alreadyCancelled && !cancellationBlocked"
          class="w-full"
          size="lg"
          variant="destructive"
          :disabled="isCancelling"
          @click="cancelAppointment"
        >
          <template v-if="isCancelling">
            <div
              class="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white"
              aria-hidden="true"
            />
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
