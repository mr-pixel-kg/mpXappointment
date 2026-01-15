<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { AlertCircle, XCircle, Calendar, Clock, AlertTriangle } from 'lucide-vue-next';
import { publicBookingApi } from '@/api/public-booking.api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import type { PublicAppointmentResponseDto } from '@/types';
import { AppointmentStatus } from '@/types';

const route = useRoute();
const { t, locale } = useI18n();

const isLoading = ref(true);
const error = ref<string | null>(null);
const appointment = ref<PublicAppointmentResponseDto | null>(null);
const isCancelling = ref(false);
const isCancelled = ref(false);
const reason = ref('');

const alreadyCancelled = computed(() => appointment.value?.status === AppointmentStatus.CANCELLED);

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString(locale.value, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTime(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleTimeString(locale.value, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function loadAppointment() {
  const token = route.params.token as string;

  if (!token) {
    error.value = t('publicBooking.cancel.invalidToken');
    isLoading.value = false;
    return;
  }

  try {
    appointment.value = await publicBookingApi.getByCancellationToken(token);
  } catch (e) {
    error.value = t('publicBooking.cancel.expired');
  } finally {
    isLoading.value = false;
  }
}

async function cancelAppointment() {
  const token = route.params.token as string;
  if (!token) return;

  isCancelling.value = true;
  error.value = null;

  try {
    await publicBookingApi.cancelByToken(
      token,
      reason.value ? { reason: reason.value } : undefined,
    );
    isCancelled.value = true;
    if (appointment.value) {
      appointment.value.status = AppointmentStatus.CANCELLED;
    }
  } catch (e) {
    error.value = t('publicBooking.cancel.error');
  } finally {
    isCancelling.value = false;
  }
}

onMounted(loadAppointment);
</script>

<template>
  <div class="mx-auto max-w-lg">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center justify-center py-12">
      <div class="border-primary h-8 w-8 animate-spin rounded-full border-b-2"></div>
    </div>

    <!-- Error State -->
    <Alert v-else-if="error && !appointment" variant="destructive">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>{{ t('publicBooking.errorTitle') }}</AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Appointment View -->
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
        <!-- Appointment Details -->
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

        <!-- Reason Input -->
        <div v-if="!isCancelled && !alreadyCancelled" class="space-y-2">
          <Label for="reason">{{ t('publicBooking.cancel.reasonLabel') }}</Label>
          <Textarea
            id="reason"
            v-model="reason"
            :placeholder="t('publicBooking.cancel.reasonPlaceholder')"
            rows="3"
          />
        </div>

        <!-- Error Alert -->
        <Alert v-if="error" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <!-- Cancel Button -->
        <Button
          v-if="!isCancelled && !alreadyCancelled"
          class="w-full"
          size="lg"
          variant="destructive"
          :disabled="isCancelling"
          @click="cancelAppointment"
        >
          <template v-if="isCancelling">
            <div class="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white"></div>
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
