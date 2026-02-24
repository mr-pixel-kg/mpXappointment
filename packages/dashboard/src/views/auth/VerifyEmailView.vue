<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { AxiosError } from 'axios';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { authApi } from '@/api/auth.api';

const { t } = useI18n();
const route = useRoute();
const isLoading = ref(true);
const error = ref<string | null>(null);
const success = ref(false);

async function verify() {
  const token = route.query.token as string;

  if (!token) {
    error.value = t('auth.verify.invalidLink');
    toast.error(t('auth.verify.invalidLink'));
    isLoading.value = false;
    return;
  }

  try {
    await authApi.verifyEmail({ token });
    success.value = true;
    toast.success(t('auth.messages.verifySuccess'), {
      description: t('auth.messages.verifySuccessDescription'),
    });
  } catch (e) {
    const message =
      (e as AxiosError<{ message?: string }>).response?.data?.message || t('auth.verify.failed');
    error.value = message;
    toast.error(message);
  } finally {
    isLoading.value = false;
  }
}

onMounted(verify);
</script>

<template>
  <AuthLayout>
    <div class="flex flex-col gap-6">
      <div v-if="isLoading" class="text-center">
        <h2 class="mb-2 text-xl font-semibold">
          {{ t('auth.verify.verifying') }}
        </h2>
        <p class="text-muted-foreground">
          {{ t('auth.verify.verifyingDescription') }}
        </p>
      </div>

      <template v-else-if="success">
        <Alert>
          <AlertTitle>{{ t('auth.verify.verified') }}</AlertTitle>
          <AlertDescription>{{ t('auth.verify.verifiedDescription') }}</AlertDescription>
        </Alert>

        <Button as-child class="w-full">
          <RouterLink to="/auth/login">
            {{ t('auth.verify.signInLink') }}
          </RouterLink>
        </Button>
      </template>

      <template v-else-if="error">
        <Alert variant="destructive">
          <AlertTitle>{{ t('auth.verify.failed') }}</AlertTitle>
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <Button as-child variant="outline" class="w-full">
          <RouterLink to="/auth/login">
            {{ t('auth.verify.backToLogin') }}
          </RouterLink>
        </Button>
      </template>
    </div>
  </AuthLayout>
</template>
