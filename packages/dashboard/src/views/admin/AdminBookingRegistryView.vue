<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { BookingInstanceResponseDto } from '@/types';
import { useAdminBookingRegistry } from '@/composables/useAdminBookingRegistry';
import { bookingRegistryApi } from '@/api/booking-registry.api';
import { getApiErrorMessage } from '@/utils/error';

import { PageHeader } from '@/components/ui/page-header';
import {
  BookingRegistryStatsCards,
  BookingRegistryTable,
  DecommissionInstanceDialog,
} from '@/components/admin/booking-registry';

const { t } = useI18n();
const router = useRouter();

const { stats, statsLoading, fetchStats, fetchInstances } = useAdminBookingRegistry();

const decommissionDialogOpen = ref(false);
const isDecommissioning = ref(false);
const decommissionTarget = ref<string | null>(null);

function handleRowClick(instance: BookingInstanceResponseDto) {
  router.push({
    name: 'admin-booking-registry-detail',
    params: { instanceId: instance.id },
  });
}

function handleDecommissionRequest(id: string) {
  decommissionTarget.value = id;
  decommissionDialogOpen.value = true;
}

async function handleDecommission() {
  if (!decommissionTarget.value) return;
  isDecommissioning.value = true;
  try {
    await bookingRegistryApi.decommission(decommissionTarget.value);
    toast.success(t('admin.bookingRegistry.actions.decommissionSuccess'));
    decommissionDialogOpen.value = false;
    decommissionTarget.value = null;
    await fetchInstances();
    await fetchStats();
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.bookingRegistry.actions.decommissionError')));
  } finally {
    isDecommissioning.value = false;
  }
}

onMounted(fetchStats);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.bookingRegistry.title')"
      :description="t('admin.bookingRegistry.description')"
    />

    <BookingRegistryStatsCards
      :stats="stats"
      :loading="statsLoading"
    />

    <BookingRegistryTable
      @row-click="handleRowClick"
      @decommission="handleDecommissionRequest"
    />

    <DecommissionInstanceDialog
      :open="decommissionDialogOpen"
      :instance-id="decommissionTarget"
      :is-updating="isDecommissioning"
      @update:open="decommissionDialogOpen = $event"
      @confirm="handleDecommission"
    />
  </div>
</template>
