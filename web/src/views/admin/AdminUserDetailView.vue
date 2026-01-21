<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { ArrowLeft } from 'lucide-vue-next';
import type { AdminUserDetailResponseDto } from '@/types';
import { type Role } from '@/types';
import { usersApi } from '@/api/users.api';

import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  UserInfoCard,
  UserStatsCard,
  UserMembershipsCard,
  UserSessionsCard,
  UserActionsCard,
  UserPasswordResetDialog,
  UserInvalidateSessionsDialog,
  UserDeleteDialog,
} from '@/components/admin/users';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const userId = route.params.userId as string;
const user = ref<AdminUserDetailResponseDto | null>(null);
const isLoading = ref(true);
const isUpdating = ref(false);
const selectedRole = ref<string>('');

const showDeleteDialog = ref(false);
const showInvalidateSessionsDialog = ref(false);
const showPasswordResetDialog = ref(false);

async function fetchUser() {
  isLoading.value = true;
  try {
    user.value = await usersApi.findOne(userId);
    selectedRole.value = user.value.role;
  } catch {
    toast.error(t('errors.generic'));
    router.push({ name: 'admin-users' });
  } finally {
    isLoading.value = false;
  }
}

async function handleRoleChange(
  newRole: string | number | bigint | boolean | Record<string, unknown> | null,
) {
  if (!user.value || newRole == null || newRole === user.value.role) return;

  isUpdating.value = true;
  try {
    await usersApi.updateUser(userId, { role: newRole as typeof Role.ADMIN | typeof Role.USER });
    user.value.role = newRole as typeof Role.ADMIN | typeof Role.USER;
    selectedRole.value = newRole as string;
    toast.success('User role updated successfully');
  } catch {
    toast.error('Failed to update user role');
    selectedRole.value = user.value.role;
  } finally {
    isUpdating.value = false;
  }
}

async function handleSendPasswordReset() {
  isUpdating.value = true;
  try {
    const result = await usersApi.sendPasswordReset(userId);
    toast.success(result.message);
    showPasswordResetDialog.value = false;
  } catch {
    toast.error('Failed to send password reset email');
  } finally {
    isUpdating.value = false;
  }
}

async function handleInvalidateSessions() {
  isUpdating.value = true;
  try {
    const result = await usersApi.invalidateSessions(userId);
    toast.success(`Invalidated ${result.invalidatedCount} session(s)`);
    showInvalidateSessionsDialog.value = false;
    await fetchUser();
  } catch {
    toast.error('Failed to invalidate sessions');
  } finally {
    isUpdating.value = false;
  }
}

async function handleDeleteUser() {
  isUpdating.value = true;
  try {
    await usersApi.deleteUser(userId);
    toast.success('User deleted successfully');
    router.push({ name: 'admin-users' });
  } catch {
    toast.error('Failed to delete user');
  } finally {
    isUpdating.value = false;
    showDeleteDialog.value = false;
  }
}

function handleViewOrganization(organizationId: string) {
  router.push({ name: 'admin-organization-detail', params: { organizationId } });
}

const fullName = computed(() => {
  if (!user.value) return '';
  return [user.value.firstName, user.value.lastName].filter(Boolean).join(' ');
});

onMounted(fetchUser);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <Button variant="ghost" size="icon" @click="router.push({ name: 'admin-users' })">
        <ArrowLeft class="h-4 w-4" />
      </Button>
      <PageHeader
        :title="isLoading ? 'Loading...' : fullName || user?.username || 'User'"
        description="User details and management"
      />
    </div>

    <div v-if="isLoading" class="space-y-6">
      <div class="grid gap-6 md:grid-cols-2">
        <Skeleton class="h-64 w-full" />
        <Skeleton class="h-64 w-full" />
      </div>
      <Skeleton class="h-48 w-full" />
      <Skeleton class="h-48 w-full" />
    </div>

    <template v-else-if="user">
      <div class="grid gap-6 md:grid-cols-2">
        <UserInfoCard
          :user="user"
          :selected-role="selectedRole"
          :is-updating="isUpdating"
          @role-change="handleRoleChange"
        />

        <UserStatsCard :stats="user.stats" :sessions-count="user.sessions.length" />
      </div>

      <UserMembershipsCard
        :memberships="user.memberships"
        @view-organization="handleViewOrganization"
      />

      <UserSessionsCard :sessions="user.sessions" />

      <UserActionsCard
        :user="user"
        :is-updating="isUpdating"
        :sessions-count="user.sessions.length"
        @open-password-reset="showPasswordResetDialog = true"
        @open-invalidate-sessions="showInvalidateSessionsDialog = true"
        @open-delete="showDeleteDialog = true"
      />
    </template>

    <UserPasswordResetDialog
      v-model:open="showPasswordResetDialog"
      :email="user?.email ?? ''"
      :is-updating="isUpdating"
      @confirm="handleSendPasswordReset"
      @cancel="showPasswordResetDialog = false"
    />

    <UserInvalidateSessionsDialog
      v-model:open="showInvalidateSessionsDialog"
      :is-updating="isUpdating"
      @confirm="handleInvalidateSessions"
      @cancel="showInvalidateSessionsDialog = false"
    />

    <UserDeleteDialog
      v-model:open="showDeleteDialog"
      :is-updating="isUpdating"
      @confirm="handleDeleteUser"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>
