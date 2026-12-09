<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Card, CardContent } from '@/components/ui/card';
import { InvitationsManager, InviteDialog } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';
import { usePermissions } from '@/composables/usePermissions';
import type { OrganizationRole } from '@/types';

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

const existingEmails = computed(() => invitations.value.map((inv) => inv.email));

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
