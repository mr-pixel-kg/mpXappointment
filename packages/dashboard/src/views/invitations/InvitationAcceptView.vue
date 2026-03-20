<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useAuthStore } from '@/stores/auth.store';
import { useInvitationStore } from '@/stores/invitation.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { invitationApi } from '@/api/invitations.api';
import { getApiErrorMessage } from '@/utils/error';
import { Loader2 } from 'lucide-vue-next';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const invitationStore = useInvitationStore();
const organizationStore = useOrganizationStore();

const isLoading = ref(true);
const error = ref<string | null>(null);

const token = computed(() => route.query.token as string | undefined);

onMounted(async () => {
  if (!token.value) {
    error.value = t('invitations.messages.invalidToken');
    isLoading.value = false;
    return;
  }

  if (authStore.isAuthenticated) {
    await acceptInvitation();
  } else {
    invitationStore.storeInvitationToken(token.value);
    await router.replace({
      name: 'login',
      query: { redirect: route.fullPath },
    });
  }
});

async function acceptInvitation() {
  if (!token.value) return;

  try {
    const membership = await invitationApi.accept(token.value);
    await organizationStore.refreshOrganizations();
    toast.success(t('invitations.messages.acceptSuccess'));

    const orgSlug = organizationStore.getSlugFromId(membership.organizationId);
    if (orgSlug) {
      await router.replace({
        name: 'organization-dashboard',
        params: { orgSlug },
      });
    } else {
      await router.replace({ name: 'home' });
    }
  } catch (err) {
    error.value = getApiErrorMessage(err, t('invitations.messages.acceptError'));
    isLoading.value = false;
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center">
    <div
      v-if="isLoading"
      class="text-center"
    >
      <Loader2 class="text-muted-foreground mx-auto h-8 w-8 animate-spin" />
      <p class="text-muted-foreground mt-4">
        {{ t('invitations.messages.processing') }}
      </p>
    </div>
    <div
      v-else-if="error"
      class="text-center"
    >
      <p class="text-destructive">
        {{ error }}
      </p>
      <RouterLink
        :to="{ name: 'home' }"
        class="text-primary mt-4 inline-block underline"
      >
        {{ t('common.actions.back') }}
      </RouterLink>
    </div>
  </div>
</template>
