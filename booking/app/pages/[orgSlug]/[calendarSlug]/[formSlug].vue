<script setup lang="ts">
import { ref, computed } from 'vue';
import { AlertCircle, CheckCircle2, Clock, Mail } from 'lucide-vue-next';
import { FormRenderer } from '~/components/forms/render';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '~/components/ui/avatar';
import type { FormSchema, PublicBookingSubmissionResponseDto } from '~/types';
import { AppointmentStatus } from '~/types';

const route = useRoute();
const { t } = useI18n();
const { getFormBySlug, submit } = useBookingApi();

const { orgSlug, calendarSlug, formSlug } = route.params as {
  orgSlug: string;
  calendarSlug: string;
  formSlug: string;
};

const { data: formData, error: fetchError } = await useAsyncData(
  `booking-form-${orgSlug}-${calendarSlug}-${formSlug}`,
  () => getFormBySlug(orgSlug, calendarSlug, formSlug),
);

const isSubmitting = ref(false);
const submitError = ref<string | null>(null);
const submissionResult = ref<PublicBookingSubmissionResponseDto | null>(null);

const formSchema = computed<FormSchema | null>(() => {
  if (!formData.value?.form.schema) return null;
  return formData.value.form.schema;
});

const isConfirmed = computed(() => submissionResult.value?.status === AppointmentStatus.CONFIRMED);

useSeoMeta({
  title: () => formData.value?.calendar.name ?? t('publicBooking.title'),
  description: () => formData.value?.calendar.description ?? t('publicBooking.seo.description'),
  ogTitle: () => formData.value?.calendar.name ?? t('publicBooking.title'),
  ogDescription: () => formData.value?.calendar.description ?? t('publicBooking.seo.description'),
  ogType: 'website',
  twitterCard: 'summary_large_image',
  twitterTitle: () => formData.value?.calendar.name ?? t('publicBooking.title'),
  twitterDescription: () => formData.value?.calendar.description ?? t('publicBooking.seo.description'),
});

defineOgImageComponent('Booking', {
  title: formData.value?.calendar.name,
  description: formData.value?.calendar.description,
  calendarName: formData.value?.calendar.name,
  formName: formData.value?.form.name,
});

async function handleSubmit(data: Record<string, unknown>) {
  if (!formData.value) return;

  isSubmitting.value = true;
  submitError.value = null;

  try {
    submissionResult.value = await submit(formData.value.id, {
      data,
      metadata: {
        locale: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        referrer: document.referrer || undefined,
      },
    });
  } catch {
    submitError.value = t('publicBooking.submitError');
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <Alert v-if="fetchError" variant="destructive" class="mb-6">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>{{ t('publicBooking.errorTitle') }}</AlertTitle>
      <AlertDescription>{{ t('publicBooking.notFound') }}</AlertDescription>
    </Alert>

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

    <template v-else-if="formData">
      <div class="mb-6 text-center">
        <Avatar v-if="formData.calendar.avatarUrl" class="mx-auto mb-3 size-48">
          <AvatarImage :src="formData.calendar.avatarUrl" :alt="formData.calendar.name" />
          <AvatarFallback>{{ formData.calendar.name.slice(0, 2).toUpperCase() }}</AvatarFallback>
        </Avatar>
        <h1 class="text-2xl font-bold">{{ formData.calendar.name }}</h1>
        <p v-if="formData.calendar.description" class="text-muted-foreground mt-1">
          {{ formData.calendar.description }}
        </p>
      </div>

      <Alert v-if="submitError" variant="destructive" class="mb-6">
        <AlertCircle class="h-4 w-4" />
        <AlertDescription>{{ submitError }}</AlertDescription>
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
