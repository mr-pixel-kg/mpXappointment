<script setup lang="ts">
import { ref, computed } from 'vue';
import { AlertCircle, CheckCircle2, Clock, Mail } from 'lucide-vue-next';
import { FormRenderer } from '~/components/forms/render';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '~/components/ui/avatar';
import { Button } from '~/components/ui/button';
import type { FormSchema, PublicBookingSubmissionResponseDto } from '~/types';
import { AppointmentStatus } from '~/types';
import { BookingApiError, getErrorMessageKey, isRetryableError } from '~/lib/api-error';

const route = useRoute();
const { t } = useI18n();
const runtimeConfig = useRuntimeConfig();
const { getFormBySlug, submit } = useBookingApi();

const { orgSlug, calendarSlug, formSlug } = route.params as {
  orgSlug: string;
  calendarSlug: string;
  formSlug: string;
};

const canonicalUrl = `${runtimeConfig.public.siteUrl}/${orgSlug}/${calendarSlug}/${formSlug}`;

const { data: formData, error: fetchError } = await useAsyncData(
  `booking-form-${orgSlug}-${calendarSlug}-${formSlug}`,
  () => getFormBySlug(orgSlug, calendarSlug, formSlug),
);

const isSubmitting = ref(false);
const submitError = ref<{ message: string; retryable: boolean } | null>(null);
const submissionResult = ref<PublicBookingSubmissionResponseDto | null>(null);
const lastSubmittedData = ref<Record<string, unknown> | null>(null);

const formSchema = computed<FormSchema | null>(() => {
  if (!formData.value?.form.schema) return null;
  return formData.value.form.schema;
});

const isConfirmed = computed(() => submissionResult.value?.status === AppointmentStatus.CONFIRMED);

const fetchErrorMessage = computed(() => {
  if (!fetchError.value) return '';
  const cause = fetchError.value.cause ?? fetchError.value;
  if (cause instanceof BookingApiError) {
    if (cause.statusCode === 404) return t('publicBooking.notFound');
    return t(getErrorMessageKey(cause));
  }
  return t('publicBooking.errors.networkError');
});

function resolveBrowserTitle(): string {
  const data = formData.value;
  if (!data?.form.browserTitle) return data?.calendar.name ?? t('publicBooking.title');

  return data.form.browserTitle
    .replace(/\{calendarName\}/g, data.calendar.name ?? '')
    .replace(/\{formName\}/g, data.form.name ?? '')
    .replace(/\{organizationName\}/g, '');
}

function resolveMetaDescription(): string {
  const data = formData.value;
  if (data?.calendar.description) return data.calendar.description;
  if (data?.calendar.name) {
    return t('publicBooking.seo.descriptionWithContext', {
      calendarName: data.calendar.name,
      formName: data.form.name ?? '',
    });
  }
  return t('publicBooking.seo.description');
}

useSeoMeta({
  title: () => resolveBrowserTitle(),
  description: () => resolveMetaDescription(),
  ogTitle: () => resolveBrowserTitle(),
  ogDescription: () => resolveMetaDescription(),
  ogUrl: canonicalUrl,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  twitterTitle: () => resolveBrowserTitle(),
  twitterDescription: () => resolveMetaDescription(),
});

useHead({
  link: computed(() => {
    const links: Array<Record<string, string>> = [{ rel: 'canonical', href: canonicalUrl }];
    const url = formData.value?.form.faviconUrl;
    if (url) {
      links.push({ rel: 'icon', type: 'image/png', sizes: '32x32', href: url, key: 'favicon' });
    }
    return links;
  }),
});

if (formData.value) {
  useSchemaOrg([
    defineOrganization({
      name: formData.value.calendar.name,
      url: `${runtimeConfig.public.siteUrl}/${orgSlug}`,
      ...(formData.value.calendar.avatarUrl && {
        logo: formData.value.calendar.avatarUrl,
        image: formData.value.calendar.avatarUrl,
      }),
    }),
    defineWebPage({
      name: resolveBrowserTitle(),
      description: resolveMetaDescription(),
      url: canonicalUrl,
    }),
  ]);

  useHead({
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: formData.value.form.name ?? formData.value.calendar.name,
          description: formData.value.calendar.description ?? resolveMetaDescription(),
          provider: {
            '@type': 'Organization',
            name: formData.value.calendar.name,
            ...(formData.value.calendar.avatarUrl && {
              logo: formData.value.calendar.avatarUrl,
            }),
          },
          url: canonicalUrl,
          potentialAction: {
            '@type': 'ReserveAction',
            target: canonicalUrl,
            name: formData.value.form.name ?? t('publicBooking.title'),
          },
        }),
      },
    ],
  });
}

defineOgImageComponent('Booking', {
  title: formData.value?.calendar.name,
  description: formData.value?.calendar.description,
  formName: formData.value?.form.name,
  avatarUrl: formData.value?.calendar.avatarUrl,
});

async function handleSubmit(data: Record<string, unknown>) {
  if (!formData.value) return;

  lastSubmittedData.value = data;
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
  } catch (error) {
    submitError.value = {
      message: t(getErrorMessageKey(error)),
      retryable: isRetryableError(error),
    };
  } finally {
    isSubmitting.value = false;
  }
}

function retrySubmit() {
  if (lastSubmittedData.value) {
    handleSubmit(lastSubmittedData.value);
  }
}
</script>

<template>
  <main class="mx-auto max-w-3xl">
    <Alert v-if="fetchError" variant="destructive" class="mb-6">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>{{ t('publicBooking.errorTitle') }}</AlertTitle>
      <AlertDescription>{{ fetchErrorMessage }}</AlertDescription>
    </Alert>

    <article v-else-if="submissionResult">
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
    </article>

    <template v-else-if="formData">
      <header class="mb-6 text-center">
        <Avatar v-if="formData.calendar.avatarUrl" class="mx-auto mb-3 size-48">
          <AvatarImage :src="formData.calendar.avatarUrl" :alt="formData.calendar.name" />
          <AvatarFallback>{{ formData.calendar.name.slice(0, 2).toUpperCase() }}</AvatarFallback>
        </Avatar>
        <h1 class="text-2xl font-bold">{{ formData.calendar.name }}</h1>
        <p v-if="formData.calendar.description" class="text-muted-foreground mt-1">
          {{ formData.calendar.description }}
        </p>
      </header>

      <Alert v-if="submitError" variant="destructive" class="mb-6">
        <AlertCircle class="h-4 w-4" />
        <AlertDescription class="flex items-center justify-between">
          <span>{{ submitError.message }}</span>
          <Button v-if="submitError.retryable" variant="outline" size="sm" @click="retrySubmit">
            {{ t('error.retry') }}
          </Button>
        </AlertDescription>
      </Alert>

      <section :aria-label="t('publicBooking.title')">
        <FormRenderer
          :schema="formSchema"
          :calendar-form-id="formData.id"
          :disabled="isSubmitting"
          :stepper="formData.form.stepper"
          @submit="handleSubmit"
        />
      </section>
    </template>
  </main>
</template>
