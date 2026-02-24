<script setup lang="ts">
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MembersManager } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';

const { t } = useI18n();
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
} = useOrganizationSettings();

onMounted(() => {
  fetchMembers();
});
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('organizations.settings.membersManager.title') }}</CardTitle>
      <CardDescription>
        {{ t('organizations.settings.membersManager.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <MembersManager
        :members="members"
        :meta="membersMeta"
        :current-user-id="currentUserId"
        :current-user-role="currentUserRole"
        :is-loading="membersLoading"
        :search-value="membersSearchInput"
        @update:search-value="(v) => (membersSearchInput = v)"
        @page-change="setMembersPage"
        @page-size-change="setMembersPageSize"
        @update-role="handleUpdateMemberRole"
        @remove-member="handleRemoveMember"
        @transfer-ownership="handleTransferOwnership"
      />
    </CardContent>
  </Card>
</template>
