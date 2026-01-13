import type { PaginationQueryDto, SortOrder } from './api.types';

export type DeviceType = 'Mobile' | 'Tablet' | 'Desktop' | 'Unknown';

export interface Session {
  id: string;
  expiresAt: string;
  ipAddress?: string | null;
  userAgent?: string;
  device?: string;
  browser?: string | null;
  browserVersion?: string | null;
  os?: string | null;
  osVersion?: string | null;
  deviceType: DeviceType;
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
}

export const SessionSortField = {
  CREATED_AT: 'created_at',
  EXPIRES_AT: 'expires_at',
} as const;

export type SessionSortField = (typeof SessionSortField)[keyof typeof SessionSortField];

export interface SessionQueryDto extends PaginationQueryDto {
  sort?: SessionSortField;
  order?: SortOrder;
}
