<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { ArrowLeft } from 'lucide-vue-next';
import type { AuditLogDetailResponseDto } from '@/types';
import { auditApi } from '@/api/audit.api';
import { useAdminBreadcrumbStore } from '@/stores/adminBreadcrumb.store';

import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AuditEventCard,
  AuditActorCard,
  AuditChangesCard,
  AuditMetadataCard,
  AuditRelatedEventsCard,
} from '@/components/admin/audit';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const adminBreadcrumbStore = useAdminBreadcrumbStore();
const auditLogId = computed(() => route.params.auditLogId as string);
const log = ref<AuditLogDetailResponseDto | null>(null);
const isLoading = ref(true);

async function fetchLog() {
  isLoading.value = true;
  try {
    log.value = await auditApi.findOne(auditLogId.value);
    adminBreadcrumbStore.setLabel(auditLogId.value, log.value.eventType);
  } catch {
    toast.error(t('errors.generic'));
    await router.push({ name: 'admin-audit' });
  } finally {
    isLoading.value = false;
  }
}

function handleViewRelatedEvent(eventId: string) {
  router.push({ name: 'admin-audit-detail', params: { auditLogId: eventId } });
}

watch(auditLogId, () => {
  fetchLog();
});

onMounted(fetchLog);
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <Button variant="ghost" size="icon" @click="router.push({ name: 'admin-audit' })">
        <ArrowLeft class="h-4 w-4" />
      </Button>
      <PageHeader
        :title="isLoading ? 'Loading...' : log?.eventType || 'Audit Log'"
        description="Audit log details"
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

    <template v-else-if="log">
      <div class="grid gap-6 md:grid-cols-2">
        <AuditEventCard :log="log" />
        <AuditActorCard :log="log" />
      </div>

      <AuditChangesCard :changes="log.changes" />

      <AuditMetadataCard :metadata="log.metadata" :error-message="log.errorMessage" />

      <AuditRelatedEventsCard
        :related-events="log.relatedEvents"
        @view-event="handleViewRelatedEvent"
      />
    </template>
  </div>
</template>
