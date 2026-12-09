import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { isAxiosError } from 'axios';
import { authApi } from '@/api/auth.api';
import { isTransientError, refreshTokens } from '@/api/token-refresh';
import { usersApi } from '@/api/users.api';
import { setLocale, type SupportedLocale, SUPPORTED_LOCALES } from '@/i18n';
import { useTheme } from '@/composables/useTheme';
import {
  getAccessToken,
  setTokens,
  clearTokens,
  getRefreshToken,
  isTokenExpired,
  getTokenSubject,
  getTokenExpiryMs,
  getDeviceToken,
  setDeviceToken,
} from '@/utils/storage';
import { useOrganizationStore } from '@/stores/organization.store';
import type {
  User,
  LoginDto,
  RegisterDto,
  AuthResponse,
  Verify2faDto,
  Theme,
  ImpersonationStatus,
} from '@/types';

const REFRESH_BUFFER_MS = 2 * 60 * 1000;
const REFRESH_RETRY_MS = 30 * 1000;
const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 30 * 1000;
const IMPERSONATION_STOP_BUFFER_MS = 30 * 1000;

export type ConnectionState = 'online' | 'reconnecting';

type RestoreResult = 'restored' | 'rejected' | 'unavailable';

export const useAuthStore = defineStore('auth', () => {
  const isInitialized = ref(false);
  const user = ref<User | null>(null);
  const isLoading = ref(false);
  const connection = ref<ConnectionState>('online');
  const impersonation = ref<ImpersonationStatus | null>(null);

  let refreshTimer: ReturnType<typeof setTimeout> | null = null;
  let impersonationTimer: ReturnType<typeof setTimeout> | null = null;
  let visibilityCleanup: (() => void) | null = null;
  let initPromise: Promise<void> | null = null;
  let wakeReconnect: (() => void) | null = null;

  const isAuthenticated = computed(() => !!user.value);
  const isImpersonating = computed(() => !!impersonation.value?.active);

  async function syncUserLanguage(userLanguage: string): Promise<void> {
    if (userLanguage in SUPPORTED_LOCALES) {
      setLocale(userLanguage as SupportedLocale);
    }
  }

  const { applyTheme } = useTheme();

  function syncUserTheme(userTheme: string): void {
    applyTheme(userTheme as Theme);
  }

  function clearRefreshTimer(): void {
    if (refreshTimer) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
  }

  async function runTokenRefresh(): Promise<void> {
    const result = await refreshTokens();
    if (result === 'ok') {
      scheduleTokenRefresh();
    } else if (result === 'rejected') {
      clearAuthState();
    } else {
      clearRefreshTimer();
      refreshTimer = setTimeout(runTokenRefresh, REFRESH_RETRY_MS);
    }
  }

  function scheduleTokenRefresh(): void {
    clearRefreshTimer();

    const accessToken = getAccessToken();
    if (!accessToken) return;

    const msUntilExpiry = getTokenExpiryMs(accessToken);
    const delay = msUntilExpiry - REFRESH_BUFFER_MS;

    if (delay <= 0) return;

    refreshTimer = setTimeout(runTokenRefresh, delay);
  }

  function clearImpersonationTimer(): void {
    if (impersonationTimer) {
      clearTimeout(impersonationTimer);
      impersonationTimer = null;
    }
  }

  function scheduleImpersonationEnd(): void {
    clearImpersonationTimer();

    const expiresAt = impersonation.value?.expiresAt;
    if (!impersonation.value?.active || !expiresAt) return;

    const delay = new Date(expiresAt).getTime() - Date.now() - IMPERSONATION_STOP_BUFFER_MS;
    impersonationTimer = setTimeout(
      () => {
        stopImpersonation().catch(() => undefined);
      },
      Math.max(delay, 0),
    );
  }

  function setupVisibilityListener(): void {
    cleanupVisibilityListener();

    const handler = async () => {
      if (document.visibilityState !== 'visible') return;

      const accessToken = getAccessToken();
      if (!accessToken) return;

      const msUntilExpiry = getTokenExpiryMs(accessToken);

      if (msUntilExpiry < 60 * 1000) {
        await runTokenRefresh();
      }
    };

    document.addEventListener('visibilitychange', handler);
    visibilityCleanup = () => document.removeEventListener('visibilitychange', handler);
  }

  function cleanupVisibilityListener(): void {
    if (visibilityCleanup) {
      visibilityCleanup();
      visibilityCleanup = null;
    }
  }

  async function loadSession(): Promise<void> {
    const [me, status] = await Promise.all([usersApi.getMe(), authApi.getImpersonation()]);
    user.value = me;
    impersonation.value = status.active ? status : null;
    if (me.language) {
      await syncUserLanguage(me.language);
    }
    if (me.theme) {
      syncUserTheme(me.theme);
    }
  }

  async function restoreSession(): Promise<RestoreResult> {
    try {
      const accessToken = getAccessToken();
      if (!accessToken || isTokenExpired(accessToken)) {
        const result = await refreshTokens();
        if (result === 'rejected') return 'rejected';
        if (result === 'unavailable') return 'unavailable';
      }

      await loadSession();
      return 'restored';
    } catch (error) {
      return isTransientError(error) ? 'unavailable' : 'rejected';
    }
  }

  function waitForReconnect(attempt: number): Promise<void> {
    const delay = Math.min(RECONNECT_BASE_DELAY_MS * 2 ** attempt, RECONNECT_MAX_DELAY_MS);

    return new Promise((resolve) => {
      const onVisible = () => {
        if (document.visibilityState === 'visible') done();
      };
      const done = () => {
        clearTimeout(timer);
        window.removeEventListener('online', done);
        document.removeEventListener('visibilitychange', onVisible);
        wakeReconnect = null;
        resolve();
      };
      const timer = setTimeout(done, delay);
      window.addEventListener('online', done);
      document.addEventListener('visibilitychange', onVisible);
      wakeReconnect = done;
    });
  }

  function retryNow(): void {
    wakeReconnect?.();
  }

  async function runInitialize(): Promise<void> {
    if (!getAccessToken() && !getRefreshToken()) {
      isInitialized.value = true;
      return;
    }

    isLoading.value = true;
    try {
      for (let attempt = 0; ; attempt++) {
        const result = await restoreSession();

        if (result === 'restored') {
          connection.value = 'online';
          scheduleTokenRefresh();
          scheduleImpersonationEnd();
          setupVisibilityListener();
          return;
        }

        if (result === 'rejected') {
          connection.value = 'online';
          clearTokens();
          user.value = null;
          impersonation.value = null;
          return;
        }

        connection.value = 'reconnecting';
        await waitForReconnect(attempt);
      }
    } finally {
      isLoading.value = false;
      isInitialized.value = true;
    }
  }

  function initialize(): Promise<void> {
    if (isInitialized.value) return Promise.resolve();
    initPromise ??= runInitialize().finally(() => {
      initPromise = null;
    });
    return initPromise;
  }

  function finalizeLogin(response: AuthResponse): void {
    setTokens(response.accessToken!, response.refreshToken!);
    if (response.deviceToken) {
      setDeviceToken(response.deviceToken);
    }
    user.value = response.user!;
    impersonation.value = null;
    if (response.user!.language) {
      syncUserLanguage(response.user!.language);
    }
    if (response.user!.theme) {
      syncUserTheme(response.user!.theme);
    }
    scheduleTokenRefresh();
    setupVisibilityListener();
    isInitialized.value = true;

    usersApi
      .getMe()
      .then((fullUser) => {
        user.value = fullUser;
      })
      .catch(() => undefined);
  }

  async function login(dto: LoginDto): Promise<AuthResponse> {
    isLoading.value = true;
    try {
      const deviceToken = getDeviceToken();
      const response = await authApi.login({
        ...dto,
        ...(deviceToken && { deviceToken }),
      });

      if (response.twoFactorRequired) {
        return response;
      }

      finalizeLogin(response);
      return response;
    } finally {
      isLoading.value = false;
    }
  }

  async function verify2fa(dto: Verify2faDto): Promise<AuthResponse> {
    isLoading.value = true;
    try {
      const response = await authApi.verify2fa(dto);
      finalizeLogin(response);
      return response;
    } finally {
      isLoading.value = false;
    }
  }

  async function register(dto: RegisterDto): Promise<void> {
    isLoading.value = true;
    try {
      await authApi.register(dto);
    } finally {
      isLoading.value = false;
    }
  }

  async function logout(): Promise<void> {
    const accessToken = getAccessToken();
    clearAuthState();
    isInitialized.value = false;
    if (accessToken) {
      await authApi.logout(accessToken).catch(console.warn);
    }
  }

  async function startImpersonation(userId: string): Promise<void> {
    const response = await authApi.impersonate(userId);
    setTokens(response.accessToken!, response.refreshToken!);
    useOrganizationStore().reset();
    window.location.assign('/');
  }

  async function stopImpersonation(): Promise<void> {
    const targetUserId = user.value?.id;
    try {
      const response = await authApi.stopImpersonation();
      clearImpersonationTimer();
      setTokens(response.accessToken!, response.refreshToken!);
      useOrganizationStore().reset();
      window.location.assign(targetUserId ? `/admin/users/${targetUserId}` : '/');
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
        clearAuthState();
        window.location.assign('/login');
        return;
      }
      throw error;
    }
  }

  function handleExternalTokenChange(accessToken: string | null): void {
    if (!accessToken) {
      clearAuthState();
      return;
    }
    if (user.value && getTokenSubject(accessToken) !== user.value.id) {
      window.location.reload();
    }
  }

  function clearAuthState(): void {
    clearRefreshTimer();
    clearImpersonationTimer();
    cleanupVisibilityListener();
    clearTokens();
    user.value = null;
    impersonation.value = null;
    isLoading.value = false;

    const organizationStore = useOrganizationStore();
    organizationStore.reset();
  }

  return {
    isInitialized,
    user,
    isLoading,
    isAuthenticated,
    connection,
    impersonation,
    isImpersonating,
    initialize,
    retryNow,
    login,
    verify2fa,
    register,
    logout,
    clearAuthState,
    startImpersonation,
    stopImpersonation,
    handleExternalTokenChange,
  };
});
