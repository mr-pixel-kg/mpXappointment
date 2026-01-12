import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authApi } from '@/api/auth.api';
import { usersApi } from '@/api/users.api';
import { setLocale, type SupportedLocale, SUPPORTED_LOCALES } from '@/i18n';
import {
  getAccessToken,
  setTokens,
  clearTokens,
  getRefreshToken,
  isTokenExpired,
} from '@/utils/storage';
import type { User, LoginDto, RegisterDto, AuthResponse } from '@/types';

export const useAuthStore = defineStore('auth', () => {
  const isInitialized = ref(false);
  const user = ref<User | null>(null);
  const isLoading = ref(false);

  const isAuthenticated = computed(() => !!user.value);

  async function syncUserLanguage(userLanguage: string): Promise<void> {
    if (userLanguage in SUPPORTED_LOCALES) {
      await setLocale(userLanguage as SupportedLocale);
    }
  }

  async function initialize(): Promise<void> {
    if (isInitialized.value) return;

    try {
      const accessToken = getAccessToken();
      const refreshToken = getRefreshToken();

      if (!accessToken || !refreshToken || isTokenExpired(accessToken)) {
        clearTokens();
        return;
      }

      isLoading.value = true;
      user.value = await usersApi.getMe();
      if (user.value?.language) {
        await syncUserLanguage(user.value.language);
      }
    } catch {
      clearTokens();
      user.value = null;
    } finally {
      isLoading.value = false;
      isInitialized.value = true;
    }
  }

  async function login(dto: LoginDto): Promise<AuthResponse> {
    isLoading.value = true;
    try {
      const response = await authApi.login(dto);
      setTokens(response.accessToken, response.refreshToken);
      user.value = response.user;
      if (response.user.language) {
        await syncUserLanguage(response.user.language);
      }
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
    isLoading.value = true;
    try {
      await authApi.logout();
    } finally {
      clearAuthState();
      isLoading.value = false;
    }
  }

  function clearAuthState(): void {
    clearTokens();
    user.value = null;
  }

  return {
    isInitialized,
    user,
    isLoading,
    isAuthenticated,
    initialize,
    login,
    register,
    logout,
    clearAuthState,
  };
});
