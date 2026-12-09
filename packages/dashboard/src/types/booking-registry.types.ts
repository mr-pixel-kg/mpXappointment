import type { PaginationQueryDto } from './api.types';

export const BookingInstanceStatus = {
  HEALTHY: 'healthy',
  UNHEALTHY: 'unhealthy',
  DEAD: 'dead',
  DEREGISTERED: 'deregistered',
} as const;
export type BookingInstanceStatus =
  (typeof BookingInstanceStatus)[keyof typeof BookingInstanceStatus];

export const BookingInstanceSortField = {
  REGISTERED_AT: 'registeredAt',
  LAST_HEARTBEAT: 'lastHeartbeat',
  ORGANIZATION_NAME: 'organizationName',
} as const;
export type BookingInstanceSortField =
  (typeof BookingInstanceSortField)[keyof typeof BookingInstanceSortField];

export interface BookingInstanceOrganizationDto {
  id: string;
  name: string;
  slug: string;
}

export interface BookingInstanceHealthCheck {
  status: 'ok' | 'error';
  message?: string;
}

export interface BookingInstanceResponseDto {
  id: string;
  instanceId: string;
  organization: BookingInstanceOrganizationDto | null;
  instanceVersion: string;
  bookingModuleVersion: string;
  baseUrl: string;
  status: BookingInstanceStatus;
  lastHeartbeat: string;
  registeredAt: string;
  metadata: Record<string, unknown> | null;
  healthChecks: Record<string, BookingInstanceHealthCheck> | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingInstanceQueryDto extends PaginationQueryDto {
  status?: BookingInstanceStatus;
  organizationSlug?: string;
  sortBy?: BookingInstanceSortField;
  sortOrder?: 'asc' | 'desc';
}

export interface OrgBookingInstanceResponseDto {
  id: string;
  baseUrl: string;
  status: BookingInstanceStatus;
  instanceVersion: string;
  organizationSlug: string | null;
}

export interface BookingRegistryStatsDto {
  healthy: number;
  unhealthy: number;
  dead: number;
  total: number;
}
