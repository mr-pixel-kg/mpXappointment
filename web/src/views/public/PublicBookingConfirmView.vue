<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { AlertCircle, CheckCircle2, Calendar, Clock } from 'lucide-vue-next';
import { publicBookingApi } from '@/api/public-booking.api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { PublicAppointmentResponseDto } from '@/types';
import { AppointmentStatus } from '@/types';

const route = useRoute();
const { t, locale } = useI18n();

const isLoading = ref(true);
const error = ref<string | null>(null);
const appointment = ref<PublicAppointmentResponseDto | null>(null);
const isConfirming = ref(false);
const isConfirmed = ref(false);

const alreadyConfirmed = computed(() => appointment.value?.status === AppointmentStatus.CONFIRMED);

const isCancelled = computed(() => appointment.value?.status === AppointmentStatus.CANCELLED);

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
    error.value = t('publicBooking.confirm.invalidToken');
    isLoading.value = false;
    return;
  }

  try {
    appointment.value = await publicBookingApi.getByConfirmationToken(token);
  } catch (e) {
    error.value = t('publicBooking.confirm.expired');
  } finally {
    isLoading.value = false;
  }
}

async function confirmAppointment() {
  const token = route.params.token as string;
  if (!token) return;

  isConfirming.value = true;
  error.value = null;

  try {
    await publicBookingApi.confirmByToken(token);
    isConfirmed.value = true;
    if (appointment.value) {
      appointment.value.status = AppointmentStatus.CONFIRMED;
    }
  } catch (e) {
    error.value = t('publicBooking.confirm.error');
  } finally {
    isConfirming.value = false;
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

        <!-- Error Alert -->
        <Alert v-if="error" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <!-- Confirm Button -->
        <Button
          v-if="!isConfirmed && !alreadyConfirmed && !isCancelled"
          class="w-full"
          size="lg"
          :disabled="isConfirming"
          @click="confirmAppointment"
        >
          <template v-if="isConfirming">
            <div class="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white"></div>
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
