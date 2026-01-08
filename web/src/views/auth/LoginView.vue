<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import type { AxiosError } from 'axios';
import { LoginForm } from '@/components/auth';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuthStore } from '@/stores/auth.store';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const isLoading = ref(false);

const redirectTo = computed(() => {
  const redirect = route.query.redirect;
  return typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/';
});

async function handleLogin(credentials: { email: string; password: string }) {
  isLoading.value = true;
  try {
    await authStore.login(credentials);
    toast.success('Welcome back!');
    await router.push(redirectTo.value);
  } catch (error) {
    const message =
      (error as AxiosError<{ message?: string }>).response?.data?.message ||
      'Unable to sign in. Please try again.';
    toast.error(message);
  } finally {
    isLoading.value = false;
  }
}
</script>

<template>
  <AuthLayout>
    <LoginForm :is-loading="isLoading" @submit="handleLogin" />
  </AuthLayout>
</template>
