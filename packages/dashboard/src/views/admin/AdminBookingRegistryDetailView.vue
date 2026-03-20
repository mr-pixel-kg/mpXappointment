<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { ArrowLeft } from 'lucide-vue-next';
import type { BookingInstanceResponseDto } from '@/types';
import { bookingRegistryApi } from '@/api/booking-registry.api';
import { useAdminBreadcrumbStore } from '@/stores/adminBreadcrumb.store';
import { getApiErrorMessage } from '@/utils/error';

import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BookingInstanceInfoCard,
  BookingInstanceMetadataCard,
  BookingInstanceActionsCard,
  DecommissionInstanceDialog,
} from '@/components/admin/booking-registry';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const adminBreadcrumbStore = useAdminBreadcrumbStore();
const instanceId = computed(() => route.params.instanceId as string);
const instance = ref<BookingInstanceResponseDto | null>(null);
const isLoading = ref(true);
const decommissionDialogOpen = ref(false);
const isDecommissioning = ref(false);

async function fetchInstance() {
  isLoading.value = true;
  try {
    instance.value = await bookingRegistryApi.findById(instanceId.value);
    adminBreadcrumbStore.setLabel(instanceId.value, instance.value.instanceId);
  } catch {
    toast.error(t('errors.generic'));
    await router.push({ name: 'admin-booking-registry' });
  } finally {
    isLoading.value = false;
  }
}

async function handleDecommission() {
  if (!instance.value) return;
  isDecommissioning.value = true;
  try {
    await bookingRegistryApi.decommission(instance.value.id);
    toast.success(t('admin.bookingRegistry.actions.decommissionSuccess'));
    decommissionDialogOpen.value = false;
    await router.push({ name: 'admin-booking-registry' });
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.bookingRegistry.actions.decommissionError')));
  } finally {
    isDecommissioning.value = false;
  }
}

watch(instanceId, () => {
  fetchInstance();
});

onMounted(fetchInstance);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <Button
        variant="ghost"
        size="icon"
        @click="router.push({ name: 'admin-booking-registry' })"
      >
        <ArrowLeft class="h-4 w-4" />
      </Button>
      <PageHeader
        :title="
          isLoading
            ? t('common.status.loading')
            : instance?.instanceId || t('admin.bookingRegistry.title')
        "
        :description="t('admin.bookingRegistry.detail.description')"
      />
    </div>

    <div
      v-if="isLoading"
      class="space-y-6"
    >
      <Skeleton class="h-64 w-full" />
      <Skeleton class="h-48 w-full" />
      <Skeleton class="h-32 w-full" />
    </div>

    <template v-else-if="instance">
      <BookingInstanceInfoCard :instance="instance" />

      <BookingInstanceMetadataCard :metadata="instance.metadata" />

      <BookingInstanceActionsCard
        :instance="instance"
        :is-updating="isDecommissioning"
        @decommission="decommissionDialogOpen = true"
      />
    </template>

    <DecommissionInstanceDialog
      :open="decommissionDialogOpen"
      :instance-id="instance?.id ?? null"
      :is-updating="isDecommissioning"
      @update:open="decommissionDialogOpen = $event"
      @confirm="handleDecommission"
    />
  </div>
</template>
