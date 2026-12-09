import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { getAccessToken, isTokenExpired } from '@/utils/storage';
import { refreshTokens } from './token-refresh';
import { useAuthStore } from '@/stores/auth.store';
import { i18n } from '@/i18n';

const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.DASHBOARD_API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

const PUBLIC_AUTH_ROUTES = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/2fa/verify',
];

function isPublicAuthRoute(url: string | undefined): boolean {
  return PUBLIC_AUTH_ROUTES.some((route) => url?.startsWith(route));
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (!isPublicAuthRoute(config.url)) {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  config.headers['x-lang'] = i18n.global.locale.value;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (isPublicAuthRoute(originalRequest.url)) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const currentToken = getAccessToken();
    const sentAuthorization = originalRequest.headers?.Authorization;
    if (
      currentToken &&
      !isTokenExpired(currentToken) &&
      sentAuthorization !== `Bearer ${currentToken}`
    ) {
      return apiClient(originalRequest);
    }

    const result = await refreshTokens();

    if (result === 'ok') {
      return apiClient(originalRequest);
    }

    if (result === 'rejected') {
      useAuthStore().clearAuthState();
      return Promise.reject(error);
    }

    return Promise.reject(
      new AxiosError('Authentication service unavailable', AxiosError.ERR_NETWORK, originalRequest),
    );
  },
);

export { apiClient };
