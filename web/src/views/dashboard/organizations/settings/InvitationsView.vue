<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { InvitationsManager, InviteDialog } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';
import type { CreateInvitationDto } from '@/types';

const { t } = useI18n();
const {
  invitations,
  invitationsLoading,
  fetchInvitations,
  handleCreateInvitation,
  handleRevokeInvitation,
} = useOrganizationSettings();

const showInviteDialog = ref(false);

onMounted(() => {
  fetchInvitations();
});

async function onCreateInvitation(data: CreateInvitationDto) {
  const success = await handleCreateInvitation(data);
  if (success) {
    showInviteDialog.value = false;
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('organizations.settings.invitationsManager.title') }}</CardTitle>
      <CardDescription>
        {{ t('organizations.settings.invitationsManager.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <InvitationsManager
        :invitations="invitations"
        :is-loading="invitationsLoading"
        @invite="showInviteDialog = true"
        @revoke="handleRevokeInvitation"
      />
    </CardContent>
  </Card>

  <InviteDialog
    v-model:open="showInviteDialog"
    :is-loading="invitationsLoading"
    @submit="onCreateInvitation"
  />
</template>
