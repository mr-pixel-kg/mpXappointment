<script setup lang="ts">
import { HardDrive, FileIcon, BarChart3 } from 'lucide-vue-next';
import { useI18n } from 'vue-i18n';
import type { StorageSummary } from '@/types';
import { OverviewStatCard } from '@/components/admin/overview';

defineProps<{
  summary: StorageSummary | null;
  loading: boolean;
  formatBytes: (bytes: string | number) => string;
}>();

const { t } = useI18n();
</script>

<template>
  <div class="grid gap-4 md:grid-cols-3">
    <OverviewStatCard
      :icon="HardDrive"
      :title="t('admin.storage.totalSize')"
      :value="summary ? formatBytes(summary.totalSize) : '0 B'"
      :subtitle="t('admin.storage.totalSizeSubtitle')"
      :loading="loading"
    />
    <OverviewStatCard
      :icon="FileIcon"
      :title="t('admin.storage.totalFiles')"
      :value="summary?.totalFiles ?? 0"
      :subtitle="t('admin.storage.totalFilesSubtitle')"
      :loading="loading"
    />
    <OverviewStatCard
      :icon="BarChart3"
      :title="t('admin.storage.avgFileSize')"
      :value="summary ? formatBytes(summary.averageFileSize) : '0 B'"
      :subtitle="t('admin.storage.avgFileSizeSubtitle')"
      :loading="loading"
    />
  </div>
</template>
