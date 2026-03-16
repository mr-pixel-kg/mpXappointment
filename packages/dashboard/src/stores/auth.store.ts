import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authApi } from '@/api/auth.api';
import { usersApi } from '@/api/users.api';
import { setLocale, type SupportedLocale, SUPPORTED_LOCALES } from '@/i18n';
import { useTheme } from '@/composables/useTheme';
import {
  getAccessToken,
  setTokens,
  clearTokens,
  getRefreshToken,
  isTokenExpired,
  getTokenExpiryMs,
  getDeviceToken,
  setDeviceToken,
} from '@/utils/storage';
import { useOrganizationStore } from '@/stores/organization.store';
import type { User, LoginDto, RegisterDto, AuthResponse, Verify2faDto, Theme } from '@/types';

const REFRESH_BUFFER_MS = 2 * 60 * 1000;

export const useAuthStore = defineStore('auth', () => {
  const isInitialized = ref(false);
  const user = ref<User | null>(null);
  const isLoading = ref(false);

  let refreshTimer: ReturnType<typeof setTimeout> | null = null;
  let visibilityCleanup: (() => void) | null = null;

  const isAuthenticated = computed(() => !!user.value);

  async function syncUserLanguage(userLanguage: string): Promise<void> {
    if (userLanguage in SUPPORTED_LOCALES) {
      setLocale(userLanguage as SupportedLocale);
    }
  }

  const { applyTheme } = useTheme();

  function syncUserTheme(userTheme: string): void {
    applyTheme(userTheme as Theme);
  }

  async function refreshTokens(): Promise<boolean> {
    const refreshToken = getRefreshToken();
    if (!refreshToken || isTokenExpired(refreshToken)) {
      return false;
    }

    try {
      const response = await authApi.refresh(refreshToken);
      setTokens(response.accessToken!, response.refreshToken!);
      return true;
    } catch {
      return false;
    }
  }

  function scheduleTokenRefresh(): void {
    if (refreshTimer) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }

    const accessToken = getAccessToken();
    if (!accessToken) return;

    const msUntilExpiry = getTokenExpiryMs(accessToken);
    const delay = msUntilExpiry - REFRESH_BUFFER_MS;

    if (delay <= 0) return;

    refreshTimer = setTimeout(async () => {
      const success = await refreshTokens();
      if (success) {
        scheduleTokenRefresh();
      }
    }, delay);
  }

  function setupVisibilityListener(): void {
    cleanupVisibilityListener();

    const handler = async () => {
      if (document.visibilityState !== 'visible') return;

      const accessToken = getAccessToken();
      if (!accessToken) return;

      const msUntilExpiry = getTokenExpiryMs(accessToken);

      if (msUntilExpiry < 60 * 1000) {
        const success = await refreshTokens();
        if (success) {
          scheduleTokenRefresh();
        } else {
          clearAuthState();
        }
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

  async function initialize(): Promise<void> {
    if (isInitialized.value) return;

    try {
      const accessToken = getAccessToken();
      const refreshToken = getRefreshToken();

      if (!accessToken && !refreshToken) {
        return;
      }

      isLoading.value = true;

      if (!accessToken || isTokenExpired(accessToken)) {
        const refreshed = await refreshTokens();
        if (!refreshed) {
          clearTokens();
          return;
        }
      }

      user.value = await usersApi.getMe();
      if (user.value?.language) {
        await syncUserLanguage(user.value.language);
      }
      if (user.value?.theme) {
        syncUserTheme(user.value.theme);
      }

      scheduleTokenRefresh();
      setupVisibilityListener();
    } catch {
      clearTokens();
      user.value = null;
    } finally {
      isLoading.value = false;
      isInitialized.value = true;
    }
  }

  function finalizeLogin(response: AuthResponse): void {
    setTokens(response.accessToken!, response.refreshToken!);
    if (response.deviceToken) {
      setDeviceToken(response.deviceToken);
    }
    user.value = response.user!;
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
    clearAuthState();
    isInitialized.value = false;
    await authApi.logout().catch(console.warn);
  }

  function clearAuthState(): void {
    if (refreshTimer) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
    cleanupVisibilityListener();
    clearTokens();
    user.value = null;
    isLoading.value = false;

    const organizationStore = useOrganizationStore();
    organizationStore.reset();
  }

  return {
    isInitialized,
    user,
    isLoading,
    isAuthenticated,
    initialize,
    login,
    verify2fa,
    register,
    logout,
    clearAuthState,
  };
});
