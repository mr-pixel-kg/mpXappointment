<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CalendarMembersManager } from '@/components/calendars/settings';
import { AddCalendarMemberDialog } from '@/components/calendars/settings';
import { useCalendarSettings } from '@/composables/useCalendarSettings';
import { useCalendarPermissions } from '@/composables/useCalendarPermissions';

const { t } = useI18n();

const { canManageMembers } = useCalendarPermissions();
const {
  members,
  membersMeta,
  membersSearchInput,
  currentUserId,
  currentUserRole,
  membersLoading,
  addMemberLoading,
  fetchMembers,
  setMembersPage,
  setMembersPageSize,
  handleUpdateMemberRole,
  handleRemoveMember,
  handleAddMember,
} = useCalendarSettings();

const addMemberDialogOpen = ref(false);

onMounted(() => {
  fetchMembers();
});

function openAddMemberDialog() {
  addMemberDialogOpen.value = true;
}

async function onAddMember(data: { userId: string; role: 'editor' | 'viewer' }) {
  const success = await handleAddMember(data);
  if (success) {
    addMemberDialogOpen.value = false;
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('calendars.settings.membersManager.title') }}</CardTitle>
      <CardDescription>
        {{ t('calendars.settings.membersManager.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <CalendarMembersManager
        :members="members"
        :meta="membersMeta"
        :current-user-id="currentUserId"
        :current-user-role="currentUserRole"
        :is-loading="membersLoading"
        :search-value="membersSearchInput"
        :can-manage="canManageMembers"
        @update:search-value="(v) => (membersSearchInput = v)"
        @page-change="setMembersPage"
        @page-size-change="setMembersPageSize"
        @update-role="handleUpdateMemberRole"
        @remove-member="handleRemoveMember"
        @add-member="openAddMemberDialog"
      />
    </CardContent>
  </Card>

  <AddCalendarMemberDialog
    v-model:open="addMemberDialogOpen"
    :is-loading="addMemberLoading"
    :current-user-role="currentUserRole"
    @submit="onAddMember"
  />
</template>
