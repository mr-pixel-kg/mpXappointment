<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Users, Building2, CalendarDays, TrendingUp } from 'lucide-vue-next';
import type {
  AuditStatsResponseDto,
  PaginatedResponse,
  AdminUserResponseDto,
  AdminOrganizationResponseDto,
} from '@/types';
import { auditApi } from '@/api/audit.api';
import { usersApi } from '@/api/users.api';
import { organizationsApi } from '@/api/organizations.api';

import { PageHeader } from '@/components/ui/page-header';
import { OverviewStatCard, OverviewRecentActivity } from '@/components/admin/overview';

const { t } = useI18n();
const router = useRouter();

const stats = ref<AuditStatsResponseDto | null>(null);
const usersData = ref<PaginatedResponse<AdminUserResponseDto> | null>(null);
const orgsData = ref<PaginatedResponse<AdminOrganizationResponseDto> | null>(null);
const isLoading = ref(true);

async function fetchData() {
  isLoading.value = true;
  try {
    const [statsData, users, orgs] = await Promise.all([
      auditApi.getStats(),
      usersApi.findAll({ page: 1, limit: 1 }),
      organizationsApi.findAll({ page: 1, limit: 1 }),
    ]);
    stats.value = statsData;
    usersData.value = users;
    orgsData.value = orgs;
  } catch {
    toast.error(t('errors.generic'));
  } finally {
    isLoading.value = false;
  }
}

function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`;
}

function handleViewAllAudit() {
  router.push({ name: 'admin-audit' });
}

function handleViewAuditDetail(eventId: string) {
  router.push({ name: 'admin-audit-detail', params: { auditLogId: eventId } });
}

onMounted(fetchData);
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('admin.overview.title')" :description="t('admin.overview.description')" />

    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <OverviewStatCard
        :icon="Users"
        :title="t('admin.overview.totalUsers')"
        :value="usersData?.meta.totalItems ?? 0"
        subtitle="Registered users"
        :loading="isLoading"
      />

      <OverviewStatCard
        :icon="Building2"
        :title="t('admin.overview.totalOrganizations')"
        :value="orgsData?.meta.totalItems ?? 0"
        subtitle="Active organizations"
        :loading="isLoading"
      />

      <OverviewStatCard
        :icon="CalendarDays"
        :title="t('admin.overview.todayEvents')"
        :value="stats?.todayCount ?? 0"
        subtitle="Audit events today"
        :loading="isLoading"
      />

      <OverviewStatCard
        :icon="TrendingUp"
        :title="t('admin.overview.successRate')"
        :value="formatPercentage(stats?.successRate ?? 0)"
        subtitle="Of all operations"
        :loading="isLoading"
      />
    </div>

    <OverviewRecentActivity @view-all="handleViewAllAudit" @view-detail="handleViewAuditDetail" />
  </div>
</template>
