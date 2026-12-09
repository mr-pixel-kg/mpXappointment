export interface BookingRouteConfig {
  bookingForm?: string;
  confirm?: string;
  cancel?: string;
  groupBooking?: string;
}

export interface BookingModuleOptions {
  serverApiUrl?: string;
  publicApiUrl?: string;
  siteUrl?: string;
  siteName?: string;
  siteDescription?: string;
  fallbackLocale?: string;
  organizationSlug?: string;
  routes?: BookingRouteConfig;
  disableRedirectMiddleware?: boolean;
  enablePreviewPage?: boolean;
  registrySecret?: string;
  registryEnabled?: boolean;
  embedEnabled?: boolean;
  resumeEnabled?: boolean;
  resumeTtlMs?: number;
}
