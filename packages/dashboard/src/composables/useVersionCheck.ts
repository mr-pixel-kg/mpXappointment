import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useIntervalFn, useDocumentVisibility, useNetwork } from '@vueuse/core';

const CHECK_INTERVAL = 60000;
const VERSION_ENDPOINT = '/version.json';

const currentVersion = import.meta.env.DASHBOARD_VERSION;

const latestVersion = ref<string | null>(null);

let isFetching = false;
let abortController: AbortController | null = null;
let lastFetchTime = Date.now();
let activeInstances = 0;

function isAbortError(e: unknown): boolean {
  return e instanceof Error && e.name === 'AbortError';
}

async function fetchLatestVersion(): Promise<void> {
  if (isFetching || !currentVersion) return;

  isFetching = true;
  abortController?.abort();
  abortController = new AbortController();

  try {
    const response = await fetch(`${VERSION_ENDPOINT}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: abortController.signal,
    });

    if (!response.ok) return;

    const payload: unknown = await response.json();
    const version = (payload as { version?: unknown })?.version;

    if (typeof version !== 'string' || !version) return;

    latestVersion.value = version;
    lastFetchTime = Date.now();

    if (version !== currentVersion) stopPolling();
  } catch (e) {
    if (isAbortError(e)) return;
  } finally {
    isFetching = false;
  }
}

const { pause: stopPolling, resume: startPolling } = useIntervalFn(
  fetchLatestVersion,
  CHECK_INTERVAL,
  { immediate: false, immediateCallback: false },
);

const isUpdateAvailable = computed(
  () => !!currentVersion && !!latestVersion.value && latestVersion.value !== currentVersion,
);

const visibility = useDocumentVisibility();
const { isOnline } = useNetwork();

watch(visibility, (state) => {
  if (activeInstances === 0 || isUpdateAvailable.value) return;

  if (state === 'hidden') {
    stopPolling();
  } else {
    if (Date.now() - lastFetchTime >= CHECK_INTERVAL) fetchLatestVersion();
    startPolling();
  }
});

watch(isOnline, (online) => {
  if (activeInstances === 0 || isUpdateAvailable.value) return;

  if (online) {
    fetchLatestVersion();
    startPolling();
  } else {
    stopPolling();
  }
});

export function useVersionCheck() {
  function reload(): void {
    window.location.reload();
  }

  onMounted(() => {
    activeInstances++;
    if (activeInstances === 1 && !isUpdateAvailable.value) {
      fetchLatestVersion();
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
    currentVersion,
    latestVersion,
    isUpdateAvailable,
    reload,
    check: fetchLatestVersion,
  };
}
