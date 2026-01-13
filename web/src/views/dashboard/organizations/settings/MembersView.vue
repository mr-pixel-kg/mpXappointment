<script setup lang="ts">
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MembersManager } from '@/components/organizations';
import { useOrganizationSettings } from '@/composables/useOrganizationSettings';

const { t } = useI18n();
const {
  members,
  currentUserId,
  currentUserRole,
  membersLoading,
  fetchMembers,
  handleUpdateMemberRole,
  handleRemoveMember,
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
        :current-user-id="currentUserId"
        :current-user-role="currentUserRole"
        :is-loading="membersLoading"
        @update-role="handleUpdateMemberRole"
        @remove-member="handleRemoveMember"
      />
    </CardContent>
  </Card>
</template>
