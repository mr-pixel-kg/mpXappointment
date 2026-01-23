<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { LoginForm } from '@/components/auth';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuthStore } from '@/stores/auth.store';
import { useInvitationStore } from '@/stores/invitation.store';
import { useOrganizationStore } from '@/stores/organization.store';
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
