<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Card, CardContent } from '@/components/ui/card';
import { InviteDialog, MembersManager } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';
import { usePermissions } from '@/composables/usePermissions';
import type { OrganizationRole } from '@/types';

const {
  members,
  membersMeta,
  membersSearchInput,
  currentUserId,
  currentUserRole,
  membersLoading,
  fetchMembers,
  setMembersPage,
  setMembersPageSize,
  handleUpdateMemberRole,
  handleRemoveMember,
  handleTransferOwnership,
  invitations,
  invitationsLoading,
  fetchInvitations,
  handleBulkCreateInvitation,
} = useOrganizationSettings();
const { canManageInvitations } = usePermissions();

const showInviteDialog = ref(false);

const existingEmails = computed(() => invitations.value.map((inv) => inv.email));

onMounted(() => {
  fetchMembers();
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
  <div class="space-y-6">
    <Card>
      <CardContent>
        <MembersManager
          :members="members"
          :meta="membersMeta"
          :current-user-id="currentUserId"
          :current-user-role="currentUserRole"
          :is-loading="membersLoading"
          :search-value="membersSearchInput"
          :can-invite="canManageInvitations"
          @update:search-value="(v) => (membersSearchInput = v)"
          @page-change="setMembersPage"
          @page-size-change="setMembersPageSize"
          @update-role="handleUpdateMemberRole"
          @remove-member="handleRemoveMember"
          @transfer-ownership="handleTransferOwnership"
          @invite="showInviteDialog = true"
        />
      </CardContent>
    </Card>

    <InviteDialog
      v-model:open="showInviteDialog"
      :is-loading="invitationsLoading"
      :existing-emails="existingEmails"
      @submit="onCreateInvitation"
    />
  </div>
</template>
