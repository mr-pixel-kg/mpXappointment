<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import { RegisterForm } from '@/components/auth';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuthStore } from '@/stores/auth.store';
import { getApiErrorMessage } from '@/utils/error';

interface RegisterData {
  email: string;
  password: string;
  username: string;
  firstName: string;
  lastName: string;
}

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const isLoading = ref(false);

async function handleRegister(data: RegisterData) {
  isLoading.value = true;
  try {
    await authStore.register(data);
    toast.success('Account created!', {
      description: 'Check your email to verify your account.',
    });
    await router.push({
      path: '/auth/login',
      query: route.query.redirect ? { redirect: route.query.redirect as string } : undefined,
    });
  } catch (error) {
    toast.error(getApiErrorMessage(error, 'Unable to create account. Please try again.'));
  } finally {
    isLoading.value = false;
  }
}
</script>

<template>
  <AuthLayout>
    <RegisterForm :is-loading="isLoading" @submit="handleRegister" />
  </AuthLayout>
</template>
