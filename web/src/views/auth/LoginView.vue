<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { LoginForm } from '@/components/auth';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuthStore } from '@/stores/auth.store';
import { getApiErrorMessage } from '@/utils/error';

const { t } = useI18n();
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
    toast.success(t('auth.messages.loginSuccess'));
    await router.push(redirectTo.value);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('auth.messages.loginError')));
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
