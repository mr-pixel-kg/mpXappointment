<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { LoginForm, TwoFactorVerifyForm } from '@/components/auth';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuthStore } from '@/stores/auth.store';
import { useInvitationStore } from '@/stores/invitation.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { getApiErrorMessage } from '@/utils/error';
import type { TwoFactorMethod, Verify2faDto } from '@/types';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const isLoading = ref(false);

const twoFactorPending = ref(false);
const challengeToken = ref('');
const twoFactorMethod = ref<TwoFactorMethod>('totp');

const redirectTo = computed(() => {
  const redirect = route.query.redirect;
  return typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/';
});

async function navigateAfterLogin() {
  const invitationStore = useInvitationStore();
  if (invitationStore.hasPendingInvitation) {
    try {
      const membership = await invitationStore.acceptPendingInvitation();
      if (membership) {
        const organizationStore = useOrganizationStore();
        await organizationStore.refreshOrganizations();
        toast.success(t('invitations.messages.acceptSuccess'));

        const orgSlug = organizationStore.getSlugFromId(membership.organizationId);
        if (orgSlug) {
          await router.push({
            name: 'organization-dashboard',
            params: { orgSlug },
          });
          return;
        }
        await router.push('/');
        return;
      }
    } catch {
      toast.error(t('invitations.messages.acceptError'));
      if (redirectTo.value.includes('/invitations/accept')) {
        await router.push('/');
        return;
      }
    }
  }

  await router.push(redirectTo.value);
}

async function handleLogin(credentials: { email: string; password: string }) {
  isLoading.value = true;
  try {
    const response = await authStore.login(credentials);

    if (response.twoFactorRequired) {
      challengeToken.value = response.challengeToken!;
      twoFactorMethod.value = response.twoFactorMethod ?? 'totp';
      twoFactorPending.value = true;
      return;
    }

    toast.success(t('auth.messages.loginSuccess'));
    await navigateAfterLogin();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('auth.messages.loginError')));
  } finally {
    isLoading.value = false;
  }
}

async function handleVerify2fa(dto: Verify2faDto) {
  isLoading.value = true;
  try {
    await authStore.verify2fa(dto);
    toast.success(t('auth.messages.loginSuccess'));
    await navigateAfterLogin();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('settings.messages.twoFactorVerifyError')));
  } finally {
    isLoading.value = false;
  }
}

function handleBackToLogin() {
  twoFactorPending.value = false;
  challengeToken.value = '';
}
</script>

<template>
  <AuthLayout>
    <TwoFactorVerifyForm
      v-if="twoFactorPending"
      :challenge-token="challengeToken"
      :method="twoFactorMethod"
      :is-loading="isLoading"
      @submit="handleVerify2fa"
      @back="handleBackToLogin"
    />
    <LoginForm v-else :is-loading="isLoading" @submit="handleLogin" />
  </AuthLayout>
</template>
