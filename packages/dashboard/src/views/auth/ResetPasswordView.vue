<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { ResetPasswordForm } from '@/components/auth';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { authApi } from '@/api/auth.api';
import { getApiErrorMessage } from '@/utils/error';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { ResetPasswordDto } from '@/types';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const isLoading = ref(false);
const isInvalidToken = ref(false);

const token = computed(() => {
  const tokenParam = route.query.token;
  return typeof tokenParam === 'string' ? tokenParam : '';
});

onMounted(() => {
  if (!token.value || token.value.length !== 64) {
    isInvalidToken.value = true;
  }
});

async function handleResetPassword(data: ResetPasswordDto) {
  isLoading.value = true;
  try {
    const response = await authApi.resetPassword(data);
    toast.success(response.message || t('auth.resetPassword.successMessage'));
    await router.push({ name: 'login', query: { redirect: '/' } });
  } catch (error) {
    const errorMessage = getApiErrorMessage(error, t('auth.resetPassword.errorMessage'));
    toast.error(errorMessage);

    if (
      errorMessage.toLowerCase().includes('expired') ||
      errorMessage.toLowerCase().includes('invalid')
    ) {
      isInvalidToken.value = true;
    }
  } finally {
    isLoading.value = false;
  }
}
</script>

<template>
  <AuthLayout>
    <Alert v-if="isInvalidToken" variant="destructive" class="mb-4">
      <AlertDescription>
        {{ t('auth.resetPassword.invalidToken') }}
        <RouterLink to="/auth/forgot-password" class="font-medium underline">
          {{ t('auth.resetPassword.requestNewLink') }}
        </RouterLink>
      </AlertDescription>
    </Alert>

    <ResetPasswordForm
      v-else
      :token="token"
      :is-loading="isLoading"
      @submit="handleResetPassword"
    />
  </AuthLayout>
</template>
