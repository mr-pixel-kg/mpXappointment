<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { InvitationsManager, InviteDialog } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';
import { usePermissions } from '@/composables/usePermissions';
import type { OrganizationRole } from '@/types';

const { t } = useI18n();
const {
  invitations,
  invitationsMeta,
  invitationsSearchInput,
  invitationsLoading,
  fetchInvitations,
  setInvitationsPage,
  setInvitationsPageSize,
  handleBulkCreateInvitation,
  handleRevokeInvitation,
  handleCopyInvitationCode,
  handleCopyInvitationLink,
} = useOrganizationSettings();
const { canManageInvitations, canShareInvitations } = usePermissions();

const showInviteDialog = ref(false);

const existingEmails = computed(() =>
  invitations.value.filter((inv) => inv.status === 'pending').map((inv) => inv.email),
);

onMounted(() => {
  fetchInvitations();
});

async function onCreateInvitation(data: {
  emails: string[];
  role: Exclude<OrganizationRole, 'owner'>;
}) {
  const result = await handleBulkCreateInvitation(data.emails, data.role);
  if (result.success > 0) {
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
        :meta="invitationsMeta"
        :is-loading="invitationsLoading"
        :search-value="invitationsSearchInput"
        :can-manage="canManageInvitations"
        :can-share="canShareInvitations"
        @update:search-value="(v) => (invitationsSearchInput = v)"
        @page-change="setInvitationsPage"
        @page-size-change="setInvitationsPageSize"
        @invite="showInviteDialog = true"
        @revoke="handleRevokeInvitation"
        @copy-code="handleCopyInvitationCode"
        @copy-link="handleCopyInvitationLink"
      />
    </CardContent>
  </Card>

  <InviteDialog
    v-model:open="showInviteDialog"
    :is-loading="invitationsLoading"
    :existing-emails="existingEmails"
    @submit="onCreateInvitation"
  />
</template>
