import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storageApi } from '@/api/storage.api';
import { getApiErrorMessage } from '@/utils/error';
import type { StorageStats } from '@/types';

export function useAdminStorage() {
  const { t } = useI18n();

  const storageStats = ref<StorageStats | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const selectedOrganizationId = ref<string | undefined>(undefined);

  async function fetchStorageStats() {
    isLoading.value = true;
    error.value = null;
    try {
      storageStats.value = await storageApi.getStats(selectedOrganizationId.value);
    } catch (err) {
      error.value = getApiErrorMessage(err, t('errors.generic'));
      toast.error(error.value);
    } finally {
      isLoading.value = false;
    }
  }

  watch(selectedOrganizationId, () => {
    void fetchStorageStats();
  });

  function formatBytes(bytes: string | number): string {
    const value = typeof bytes === 'string' ? Number(bytes) : bytes;
    if (value === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const k = 1024;
    const i = Math.floor(Math.log(value) / Math.log(k));
    const size = value / Math.pow(k, i);
    return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  }

  return {
    storageStats,
    isLoading,
    error,
    selectedOrganizationId,
    fetchStorageStats,
    formatBytes,
  };
}
