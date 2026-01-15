<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { AlertCircle, CheckCircle2, Clock, Mail } from 'lucide-vue-next';
import { publicBookingApi } from '@/api/public-booking.api';
import { FormRenderer } from '@/components/forms/render';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type {
  PublicBookingFormResponseDto,
  PublicBookingSubmissionResponseDto,
  FormSchema,
} from '@/types';
import { AppointmentStatus } from '@/types';

const route = useRoute();
const { t } = useI18n();

const isLoading = ref(true);
const error = ref<string | null>(null);
const formData = ref<PublicBookingFormResponseDto | null>(null);
const isSubmitting = ref(false);
const submissionResult = ref<PublicBookingSubmissionResponseDto | null>(null);

const formSchema = computed<FormSchema | null>(() => {
  if (!formData.value?.form.schema) return null;
  return formData.value.form.schema as FormSchema;
});

const isConfirmed = computed(() => submissionResult.value?.status === AppointmentStatus.CONFIRMED);

async function loadForm() {
  const { orgSlug, calendarSlug, calendarFormSlug } = route.params;

  if (!orgSlug || !calendarSlug || !calendarFormSlug) {
    error.value = t('publicBooking.notFound');
    isLoading.value = false;
    return;
  }

  try {
    formData.value = await publicBookingApi.getFormBySlug(
      orgSlug as string,
      calendarSlug as string,
      calendarFormSlug as string,
    );
  } catch (e) {
    error.value = t('publicBooking.notFound');
  } finally {
    isLoading.value = false;
  }
}

async function handleSubmit(data: Record<string, unknown>) {
  if (!formData.value) return;

  isSubmitting.value = true;
  error.value = null;

  try {
    const result = await publicBookingApi.submit(formData.value.id, {
      data,
      metadata: {
        locale: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        referrer: document.referrer || undefined,
      },
    });
    submissionResult.value = result;
  } catch (e) {
    error.value = t('publicBooking.submitError');
  } finally {
    isSubmitting.value = false;
  }
}

function formatDateTime(dateStr: string, timeStr: string): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    const formatted = date.toLocaleDateString(navigator.language, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return timeStr ? `${formatted}, ${timeStr}` : formatted;
  } catch {
    return dateStr;
  }
}

onMounted(loadForm);
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center justify-center py-12">
      <div class="border-primary h-8 w-8 animate-spin rounded-full border-b-2"></div>
    </div>

    <!-- Error State -->
    <Alert v-else-if="error && !submissionResult" variant="destructive" class="mb-6">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>{{ t('publicBooking.errorTitle') }}</AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Success State -->
    <template v-else-if="submissionResult">
      <Card>
        <CardHeader class="text-center">
          <div
            class="bg-primary/10 mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
          >
            <CheckCircle2 v-if="isConfirmed" class="text-primary h-8 w-8" />
            <Mail v-else class="text-primary h-8 w-8" />
          </div>
          <CardTitle class="text-2xl">
            {{ t('publicBooking.success.title') }}
          </CardTitle>
          <CardDescription>
            {{
              isConfirmed
                ? t('publicBooking.success.confirmed')
                : t('publicBooking.success.pending')
            }}
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
          <div v-if="formData" class="space-y-3 rounded-lg border p-4">
            <div class="text-muted-foreground flex items-center gap-2">
              <Clock class="h-4 w-4" />
              <span class="text-sm font-medium">
                {{ t('publicBooking.success.appointmentDetails') }}
              </span>
            </div>
            <div class="grid gap-2 text-sm">
              <div class="flex justify-between">
                <span class="text-muted-foreground">
                  {{ t('publicBooking.success.calendar') }}
                </span>
                <span class="font-medium">{{ formData.calendar.name }}</span>
              </div>
            </div>
          </div>

          <p v-if="!isConfirmed" class="text-muted-foreground text-center text-sm">
            {{ t('publicBooking.success.checkEmail') }}
          </p>
        </CardContent>
      </Card>
    </template>

    <!-- Form View -->
    <template v-else-if="formData">
      <div class="mb-6 text-center">
        <h1 class="text-2xl font-bold">{{ formData.calendar.name }}</h1>
        <p v-if="formData.calendar.description" class="text-muted-foreground mt-1">
          {{ formData.calendar.description }}
        </p>
      </div>

      <Alert v-if="error" variant="destructive" class="mb-6">
        <AlertCircle class="h-4 w-4" />
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>

      <FormRenderer
        :schema="formSchema"
        :calendar-form-id="formData.id"
        :disabled="isSubmitting"
        @submit="handleSubmit"
      />
    </template>
  </div>
</template>
