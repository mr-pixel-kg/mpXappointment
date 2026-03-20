<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import type { AdminUserResponseDto } from '@/types';

import { PageHeader } from '@/components/ui/page-header';
import { UsersTable } from '@/components/admin/users';

const { t } = useI18n();
const router = useRouter();

function handleRowClick(user: AdminUserResponseDto) {
  router.push({ name: 'admin-user-detail', params: { userId: user.id } });
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.users.title')"
      :description="t('admin.users.description')"
    />

    <UsersTable @row-click="handleRowClick" />
  </div>
</template>
