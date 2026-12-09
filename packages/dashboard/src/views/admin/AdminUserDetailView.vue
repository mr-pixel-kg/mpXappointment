<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { AdminUserDetailResponseDto } from '@/types';
import { Role } from '@/types';
import { usersApi } from '@/api/users.api';
import { useAdminBreadcrumbStore } from '@/stores/adminBreadcrumb.store';
import { useAuthStore } from '@/stores/auth.store';
import { getApiErrorMessage } from '@/utils/error';
import { buildReturnState, useBackTarget } from '@/composables/useReturnNavigation';

import { PageHeader } from '@/components/ui/page-header';
import { BackButton } from '@/components/ui/back-button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  UserInfoCard,
  UserStatsCard,
  UserMembershipsCard,
  UserSessionsCard,
  UserActionsCard,
  UserPasswordResetDialog,
  UserInvalidateSessionsDialog,
  UserImpersonateDialog,
  UserDeleteDialog,
  UserEditDialog,
} from '@/components/admin/users';
import { AuditTable } from '@/components/admin/audit';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const adminBreadcrumbStore = useAdminBreadcrumbStore();
const authStore = useAuthStore();
const { backTarget } = useBackTarget(() => ({ name: 'admin-users' }));
const userId = route.params.userId as string;
const user = ref<AdminUserDetailResponseDto | null>(null);
const isLoading = ref(true);
const isUpdating = ref(false);

const showDeleteDialog = ref(false);
const showInvalidateSessionsDialog = ref(false);
const showPasswordResetDialog = ref(false);
const showEditDialog = ref(false);
const showImpersonateDialog = ref(false);

async function fetchUser() {
  isLoading.value = true;
  try {
    user.value = await usersApi.findOne(userId);
    adminBreadcrumbStore.setLabel(userId, user.value.username);
  } catch {
    toast.error(t('errors.generic'));
    router.push({ name: 'admin-users' });
  } finally {
    isLoading.value = false;
  }
}

async function handleSendPasswordReset() {
  isUpdating.value = true;
  try {
    const result = await usersApi.sendPasswordReset(userId);
    toast.success(result.message);
    showPasswordResetDialog.value = false;
  } catch {
    toast.error(t('admin.users.messages.passwordResetError'));
  } finally {
    isUpdating.value = false;
  }
}

async function handleInvalidateSessions() {
  isUpdating.value = true;
  try {
    const result = await usersApi.invalidateSessions(userId);
    toast.success(
      t('admin.users.messages.sessionsInvalidated', { count: result.invalidatedCount }),
    );
    showInvalidateSessionsDialog.value = false;
    await fetchUser();
  } catch {
    toast.error(t('admin.users.messages.sessionsInvalidateError'));
  } finally {
    isUpdating.value = false;
  }
}

async function handleDeleteUser() {
  isUpdating.value = true;
  try {
    await usersApi.deleteUser(userId);
    toast.success(t('admin.users.messages.deleteSuccess'));
    router.push({ name: 'admin-users' });
  } catch {
    toast.error(t('admin.users.messages.deleteError'));
  } finally {
    isUpdating.value = false;
    showDeleteDialog.value = false;
  }
}

async function handleImpersonate() {
  isUpdating.value = true;
  try {
    await authStore.startImpersonation(userId);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.users.messages.impersonateError')));
    isUpdating.value = false;
  }
}

function handleViewOrganization(organizationId: string) {
  router.push({
    name: 'admin-organization-detail',
    params: { organizationId },
    state: buildReturnState(route),
  });
}

const fullName = computed(() => {
  if (!user.value) return '';
  return [user.value.firstName, user.value.lastName].filter(Boolean).join(' ');
});

const canImpersonate = computed(
  () =>
    !!user.value &&
    user.value.role !== Role.ADMIN &&
    user.value.id !== authStore.user?.id &&
    !authStore.isImpersonating,
);

onMounted(fetchUser);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <BackButton :to="backTarget" />
      <PageHeader
        :title="
          isLoading
            ? t('common.status.loading')
            : fullName || user?.username || t('admin.users.title')
        "
        :description="t('admin.users.detail.description')"
      />
    </div>

    <div
      v-if="isLoading"
      class="space-y-6"
    >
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
          @open-edit="showEditDialog = true"
          @updated="fetchUser"
        />

        <UserStatsCard
          :stats="user.stats"
          :sessions-count="user.sessions.length"
        />
      </div>

      <UserMembershipsCard
        :memberships="user.memberships"
        :user="user"
        @view-organization="handleViewOrganization"
        @membership-changed="fetchUser"
      />

      <UserSessionsCard
        :sessions="user.sessions"
        @session-revoked="fetchUser"
      />

      <AuditTable
        :user-id="userId"
        :title="t('admin.audit.title')"
        :description="t('admin.audit.description')"
        :default-page-size="10"
        :show-export="false"
        :show-user-filter="false"
        @row-click="
          (log) =>
            router.push({
              name: 'admin-audit-detail',
              params: { auditLogId: log.id },
              state: buildReturnState(route),
            })
        "
      />

      <UserActionsCard
        :user="user"
        :is-updating="isUpdating"
        :sessions-count="user.sessions.length"
        :can-impersonate="canImpersonate"
        @open-impersonate="showImpersonateDialog = true"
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

    <UserImpersonateDialog
      v-model:open="showImpersonateDialog"
      :name="fullName || user?.username || ''"
      :is-updating="isUpdating"
      @confirm="handleImpersonate"
      @cancel="showImpersonateDialog = false"
    />

    <UserDeleteDialog
      v-model:open="showDeleteDialog"
      :is-updating="isUpdating"
      @confirm="handleDeleteUser"
      @cancel="showDeleteDialog = false"
    />

    <UserEditDialog
      v-model:open="showEditDialog"
      :user="user"
      @updated="fetchUser"
    />
  </div>
</template>
