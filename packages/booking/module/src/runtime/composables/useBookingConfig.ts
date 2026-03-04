import { computed } from 'vue';
import { useRuntimeConfig } from '#imports';
import type { BookingRouteConfig } from '../types';

export interface BookingConfig {
  apiBaseUrl: string;
  siteUrl: string;
  appVersion: string;
  routes: BookingRouteConfig;
}

export function useBookingConfig() {
  const runtimeConfig = useRuntimeConfig();

  return computed<BookingConfig>(() => ({
    apiBaseUrl: runtimeConfig.public.apiBaseUrl as string,
    siteUrl: runtimeConfig.public.siteUrl as string,
    appVersion: runtimeConfig.public.appVersion as string,
    routes: (runtimeConfig.public.bookingRoutes as BookingRouteConfig) ?? {},
  }));
}
