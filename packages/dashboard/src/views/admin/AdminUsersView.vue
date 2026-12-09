<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { AdminUserResponseDto } from '@/types';
import { Role } from '@/types';
import { useAuthStore } from '@/stores/auth.store';
import { getApiErrorMessage } from '@/utils/error';

import { PageHeader } from '@/components/ui/page-header';
import { UsersTable, UserImpersonateDialog } from '@/components/admin/users';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const impersonateTarget = ref<AdminUserResponseDto | null>(null);
const isImpersonating = ref(false);
const showImpersonateDialog = ref(false);

const impersonateTargetName = computed(() => {
  const target = impersonateTarget.value;
  if (!target) return '';
  return [target.firstName, target.lastName].filter(Boolean).join(' ') || target.username;
});

function handleRowClick(user: AdminUserResponseDto) {
  router.push({ name: 'admin-user-detail', params: { userId: user.id } });
}

function canImpersonate(user: AdminUserResponseDto): boolean {
  return user.role !== Role.ADMIN && user.id !== authStore.user?.id && !authStore.isImpersonating;
}

function openImpersonate(user: AdminUserResponseDto) {
  impersonateTarget.value = user;
  showImpersonateDialog.value = true;
}

async function handleImpersonate() {
  const target = impersonateTarget.value;
  if (!target) return;
  isImpersonating.value = true;
  try {
    await authStore.startImpersonation(target.id);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.users.messages.impersonateError')));
    isImpersonating.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.users.title')"
      :description="t('admin.users.description')"
    />

    <UsersTable
      :can-impersonate="canImpersonate"
      @row-click="handleRowClick"
      @impersonate="openImpersonate"
    />

    <UserImpersonateDialog
      v-model:open="showImpersonateDialog"
      :name="impersonateTargetName"
      :is-updating="isImpersonating"
      @confirm="handleImpersonate"
      @cancel="showImpersonateDialog = false"
    />
  </div>
</template>
