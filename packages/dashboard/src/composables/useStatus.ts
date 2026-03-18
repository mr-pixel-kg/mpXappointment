import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useIntervalFn, useDocumentVisibility, useNetwork } from '@vueuse/core';
import { statusApi } from '@/api/status.api';
import { getApiErrorMessage } from '@/utils/error';
import type { StatusOverview, Monitor, Incident, Maintenance } from '@/types/status.types';
import { OverallStatus, MonitorStatus } from '@/types/status.types';

const REFRESH_INTERVAL = 15000;
const MAX_RETRIES = 3;
const BASE_RETRY_DELAY = 1000;

const summary = ref<StatusOverview | null>(null);
const monitors = ref<Monitor[]>([]);
const incidents = ref<Incident[]>([]);
const maintenances = ref<Maintenance[]>([]);
const isLoading = ref(false);
const isInitialized = ref(false);
const isDisabled = ref(false);
const error = ref<string | null>(null);

let isFetching = false;
let abortController: AbortController | null = null;
let lastFetchTime = Date.now();
let activeInstances = 0;

function isAbortError(e: unknown): boolean {
  return e instanceof Error && e.name === 'AbortError';
}

function isRetryableError(e: unknown): boolean {
  if (e instanceof Error && 'response' in e) {
    const status = (e as { response?: { status?: number } }).response?.status;
    if (status && status >= 400 && status < 500) return false;
    if (status === 503) return false;
  }
  return true;
}

async function fetchStatus(): Promise<boolean> {
  if (isFetching) return false;

  isFetching = true;
  abortController?.abort();
  abortController = new AbortController();
  const signal = abortController.signal;

  if (!isInitialized.value) isLoading.value = true;

  try {
    const overview = await statusApi.getStatusOverview(signal);

    if ('enabled' in overview && overview.enabled === false) {
      isDisabled.value = true;
      stopPolling();
      error.value = null;
      isInitialized.value = true;
      return true;
    }

    const status = overview as StatusOverview;
    summary.value = status;
    monitors.value = status.monitorsList;
    incidents.value = status.incidents;
    maintenances.value = status.maintenances;
    error.value = null;
    isInitialized.value = true;
    lastFetchTime = Date.now();
    return true;
  } catch (e) {
    if (isAbortError(e)) return false;
    error.value = getApiErrorMessage(e);
    return false;
  } finally {
    isFetching = false;
    isLoading.value = false;
  }
}

async function fetchWithRetry(): Promise<void> {
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const success = await fetchStatus();
    if (success) return;

    if (!isRetryableError(error.value)) return;

    if (attempt < MAX_RETRIES - 1) {
      const delay = BASE_RETRY_DELAY * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

const {
  pause: stopPolling,
  resume: startPolling,
  isActive: isPolling,
} = useIntervalFn(fetchWithRetry, REFRESH_INTERVAL, { immediate: false, immediateCallback: false });

const visibility = useDocumentVisibility();
const { isOnline } = useNetwork();

watch(visibility, (state) => {
  if (activeInstances === 0) return;

  if (state === 'hidden') {
    stopPolling();
  } else {
    const timeSinceLastFetch = Date.now() - lastFetchTime;
    if (timeSinceLastFetch >= REFRESH_INTERVAL) {
      fetchWithRetry();
    }
    startPolling();
  }
});

watch(isOnline, (online) => {
  if (activeInstances === 0) return;

  if (online) {
    fetchWithRetry();
    startPolling();
  } else {
    stopPolling();
  }
});

export function useStatus() {
  const downMonitors = computed(() =>
    monitors.value.filter((m) => m.status === MonitorStatus.DOWN),
  );

  const maintenanceMonitors = computed(() =>
    monitors.value.filter((m) => m.status === MonitorStatus.MAINTENANCE),
  );

  const hasIssues = computed(
    () =>
      (summary.value?.activeIncidents ?? 0) > 0 ||
      (summary.value?.scheduledMaintenances ?? 0) > 0 ||
      downMonitors.value.length > 0,
  );

  const issueCount = computed(
    () => (summary.value?.activeIncidents ?? 0) + (summary.value?.scheduledMaintenances ?? 0),
  );

  const statusColorClass = computed(() => {
    if (!summary.value) return 'bg-muted';
    const map: Record<string, string> = {
      [OverallStatus.OPERATIONAL]: 'bg-green-500',
      [OverallStatus.DEGRADED]: 'bg-yellow-500',
      [OverallStatus.PARTIAL_OUTAGE]: 'bg-orange-500',
      [OverallStatus.MAJOR_OUTAGE]: 'bg-red-500',
      [OverallStatus.MAINTENANCE]: 'bg-blue-500',
      [OverallStatus.UNKNOWN]: 'bg-muted',
    };
    return map[summary.value.status] ?? 'bg-muted';
  });

  const shouldPulse = computed(
    () =>
      summary.value?.status !== OverallStatus.OPERATIONAL &&
      summary.value?.status !== OverallStatus.UNKNOWN &&
      isInitialized.value,
  );

  const isVisible = computed(() => isInitialized.value && !error.value && !isDisabled.value);

  onMounted(() => {
    activeInstances++;
    if (activeInstances === 1) {
      isDisabled.value = false;
      fetchWithRetry();
      startPolling();
    }
  });

  onUnmounted(() => {
    activeInstances--;
    if (activeInstances === 0) {
      stopPolling();
      abortController?.abort();
      abortController = null;
    }
  });

  return {
    summary,
    monitors,
    incidents,
    maintenances,
    downMonitors,
    maintenanceMonitors,
    isLoading,
    isInitialized,
    error,
    isDisabled,
    hasIssues,
    issueCount,
    statusColorClass,
    shouldPulse,
    isVisible,
    isPolling,
    refresh: fetchWithRetry,
  };
}
