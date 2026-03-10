<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import type { BookingInstanceResponseDto } from '@/types';
import { useAdminBookingRegistry } from '@/composables/useAdminBookingRegistry';

import { PageHeader } from '@/components/ui/page-header';
import {
  BookingRegistryStatsCards,
  BookingRegistryTable,
} from '@/components/admin/booking-registry';

const { t } = useI18n();
const router = useRouter();

const { stats, statsLoading, fetchStats } = useAdminBookingRegistry();

function handleRowClick(instance: BookingInstanceResponseDto) {
  router.push({
    name: 'admin-booking-registry-detail',
    params: { instanceId: instance.id },
  });
}

onMounted(fetchStats);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.bookingRegistry.title')"
      :description="t('admin.bookingRegistry.description')"
    />

    <BookingRegistryStatsCards :stats="stats" :loading="statsLoading" />

    <BookingRegistryTable @row-click="handleRowClick" />
  </div>
</template>
