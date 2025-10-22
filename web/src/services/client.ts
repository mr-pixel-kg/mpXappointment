import axios, { type AxiosInstance, InternalAxiosRequestConfig } from "axios";

import { useAuthStore } from "@/stores/auth.store";

/**
 * Resolve api url based on VITE_API_BASE_URL environment variable
 * Patterns:
 * - ":port" -> current domain with specified port
 * - "/path" -> current domain with specified path
 * - "domain:port/path" -> exact specification
 */
export function resolveApiUrl(): string {
  const webApiUrl = import.meta.env.VITE_API_BASE_URL;

  if (!webApiUrl) {
    return "";
  }
  if (webApiUrl.startsWith(":")) {
    const port = webApiUrl.substring(1);
    const currentProtocol = window.location.protocol;
    const currentHostname = window.location.hostname;
    return `${currentProtocol}//${currentHostname}:${port}`;
  }

  if (webApiUrl.startsWith("/")) {
    return webApiUrl;
  }

  if (!webApiUrl.startsWith("http://") && !webApiUrl.startsWith("https://")) {
    const currentProtocol = window.location.protocol;
    return `${currentProtocol}//${webApiUrl}`;
  }

  return webApiUrl;
}

const baseURL = resolveApiUrl();
const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 10000,
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const authStore = useAuthStore();
    if (authStore.token && config.headers) {
      config.headers.Authorization = `Bearer ${authStore.token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const authStore = useAuthStore();

    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true;
      authStore.logout();
    }

    return Promise.reject(error);
  },
);
export function getApiBaseUrl(): string {
  return baseURL;
}

export default apiClient;
