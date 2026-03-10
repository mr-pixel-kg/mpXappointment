<script setup lang="ts">
import { Server, HeartPulse, AlertTriangle, Skull } from 'lucide-vue-next';
import { useI18n } from 'vue-i18n';
import type { BookingRegistryStatsDto } from '@/types';
import { OverviewStatCard } from '@/components/admin/overview';

defineProps<{
  stats: BookingRegistryStatsDto | null;
  loading: boolean;
}>();

const { t } = useI18n();
</script>

<template>
  <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
    <OverviewStatCard
      :icon="Server"
      :title="t('admin.bookingRegistry.stats.total')"
      :value="stats?.total ?? 0"
      :subtitle="t('admin.bookingRegistry.stats.total')"
      :loading="loading"
    />
    <OverviewStatCard
      :icon="HeartPulse"
      :title="t('admin.bookingRegistry.stats.healthy')"
      :value="stats?.healthy ?? 0"
      :subtitle="t('admin.bookingRegistry.stats.healthy')"
      :loading="loading"
    />
    <OverviewStatCard
      :icon="AlertTriangle"
      :title="t('admin.bookingRegistry.stats.unhealthy')"
      :value="stats?.unhealthy ?? 0"
      :subtitle="t('admin.bookingRegistry.stats.unhealthy')"
      :loading="loading"
    />
    <OverviewStatCard
      :icon="Skull"
      :title="t('admin.bookingRegistry.stats.dead')"
      :value="stats?.dead ?? 0"
      :subtitle="t('admin.bookingRegistry.stats.dead')"
      :loading="loading"
    />
  </div>
</template>
