<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { toast } from 'vue-sonner';
import type { AxiosError } from 'axios';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { authApi } from '@/api/auth.api';

const route = useRoute();
const isLoading = ref(true);
const error = ref<string | null>(null);
const success = ref(false);

async function verify() {
  const token = route.query.token as string;

  if (!token) {
    error.value = 'Invalid verification link';
    toast.error('Invalid verification link');
    isLoading.value = false;
    return;
  }

  try {
    await authApi.verifyEmail({ token });
    success.value = true;
    toast.success('Email verified!', {
      description: 'You can now sign in to your account',
    });
  } catch (e) {
    const message =
      (e as AxiosError<{ message?: string }>).response?.data?.message || 'Verification failed';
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
        <h2 class="mb-2 text-xl font-semibold">Verifying your email...</h2>
        <p class="text-muted-foreground">Please wait while we verify your email address.</p>
      </div>

      <template v-else-if="success">
        <Alert>
          <AlertTitle>Email verified!</AlertTitle>
          <AlertDescription>Your email has been successfully verified.</AlertDescription>
        </Alert>

        <Button as-child class="w-full">
          <RouterLink to="/auth/login">Sign in to your account</RouterLink>
        </Button>
      </template>

      <template v-else-if="error">
        <Alert variant="destructive">
          <AlertTitle>Verification failed</AlertTitle>
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <Button as-child variant="outline" class="w-full">
          <RouterLink to="/auth/login">Back to sign in</RouterLink>
        </Button>
      </template>
    </div>
  </AuthLayout>
</template>
