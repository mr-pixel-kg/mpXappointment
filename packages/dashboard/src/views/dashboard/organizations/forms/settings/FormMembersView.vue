<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormMembersManager } from '@/components/forms/settings';
import { AddFormMemberDialog } from '@/components/forms/settings';
import { useFormSettings } from '@/composables/useFormSettings';

const { t } = useI18n();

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
} = useFormSettings();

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
      <CardTitle>{{ t('forms.settings.membersManager.title') }}</CardTitle>
      <CardDescription>
        {{ t('forms.settings.membersManager.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <FormMembersManager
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
        @add-member="openAddMemberDialog"
      />
    </CardContent>
  </Card>

  <AddFormMemberDialog
    v-model:open="addMemberDialogOpen"
    :is-loading="addMemberLoading"
    :current-user-role="currentUserRole"
    @submit="onAddMember"
  />
</template>
