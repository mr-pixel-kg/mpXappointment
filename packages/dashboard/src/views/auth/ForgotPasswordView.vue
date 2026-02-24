<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { ForgotPasswordForm } from '@/components/auth';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { authApi } from '@/api/auth.api';
import { getApiErrorMessage } from '@/utils/error';
import type { ForgotPasswordDto } from '@/types';

const { t } = useI18n();
const isLoading = ref(false);
const isSuccess = ref(false);

async function handleForgotPassword(data: ForgotPasswordDto) {
  isLoading.value = true;
  try {
    const response = await authApi.forgotPassword(data);
    isSuccess.value = true;
    toast.success(response.message || t('auth.forgotPassword.successMessage'));
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('auth.forgotPassword.errorMessage')));
  } finally {
    isLoading.value = false;
  }
}
</script>

<template>
  <AuthLayout>
    <ForgotPasswordForm
      :is-loading="isLoading"
      :is-success="isSuccess"
      @submit="handleForgotPassword"
    />
  </AuthLayout>
</template>
