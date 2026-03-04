import { useRuntimeConfig } from '#imports';
import type { BookingRouteConfig } from '../types';

export interface BookingConfig {
  apiBaseUrl: string;
  siteUrl: string;
  siteName: string;
  siteDescription: string;
  appVersion: string;
  routes: BookingRouteConfig;
}

export function useBookingConfig(): BookingConfig {
  const rc = useRuntimeConfig();

  return {
    get apiBaseUrl() {
      return rc.public.apiBaseUrl as string;
    },
    get siteUrl() {
      return rc.public.siteUrl as string;
    },
    get siteName() {
      return rc.public.siteName as string;
    },
    get siteDescription() {
      return rc.public.siteDescription as string;
    },
    get appVersion() {
      return rc.public.appVersion as string;
    },
    get routes() {
      return (rc.public.bookingRoutes as BookingRouteConfig) ?? {};
    },
  };
}
