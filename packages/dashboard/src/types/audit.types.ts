import type { PaginationQueryDto, SortOrder } from './api.types';

export const ActorType = {
  USER: 'user',
  SYSTEM: 'system',
  SERVICE: 'service',
} as const;

export type ActorType = (typeof ActorType)[keyof typeof ActorType];

export const AuditStatus = {
  SUCCESS: 'success',
  FAILURE: 'failure',
} as const;

export type AuditStatus = (typeof AuditStatus)[keyof typeof AuditStatus];

export const AuditLogSortField = {
  CREATED_AT: 'createdAt',
  EVENT_TYPE: 'eventType',
} as const;

export type AuditLogSortField = (typeof AuditLogSortField)[keyof typeof AuditLogSortField];

export const AuditExportFormat = {
  CSV: 'csv',
  JSON: 'json',
} as const;

export type AuditExportFormat = (typeof AuditExportFormat)[keyof typeof AuditExportFormat];

export interface AuditStatsQueryDto {
  from?: string;
  to?: string;
}

export interface AuditLogsQueryDto extends PaginationQueryDto {
  eventTypes?: string;
  actorType?: ActorType;
  actorId?: string;
  resourceType?: string;
  resourceId?: string;
  status?: AuditStatus;
  correlationId?: string;
  ipAddress?: string;
  from?: string;
  to?: string;
  sortBy?: AuditLogSortField;
  sortOrder?: SortOrder;
}

export interface AuditExportQueryDto extends AuditLogsQueryDto {
  format?: AuditExportFormat;
}

export interface EventsOverTimeDto {
  date: string;
  success: number;
  failure: number;
}

export interface EventsByTypeDto {
  eventType: string;
  count: number;
}

export interface EventsByResourceTypeDto {
  resourceType: string;
  count: number;
}

export interface TopActorDto {
  actorId: string;
  actorUsername: string;
  count: number;
}

export interface RecentActivityDto {
  id: string;
  eventType: string;
  resourceType: string;
  status: AuditStatus;
  createdAt: string;
}

export interface AuditStatsResponseDto {
  totalEvents: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  todayCount: number;
  eventsOverTime: EventsOverTimeDto[];
  eventsByType: EventsByTypeDto[];
  eventsByResourceType: EventsByResourceTypeDto[];
  topActors: TopActorDto[];
  recentActivity: RecentActivityDto[];
}

export interface AuditLogActorDto {
  id: string;
  username: string;
  email: string;
}

export interface AuditLogResponseDto {
  id: string;
  createdAt: string;
  actorId?: string | null;
  actor?: AuditLogActorDto | null;
  impersonator?: AuditLogActorDto | null;
  actorType: ActorType;
  eventType: string;
  resourceType: string;
  resourceId: string;
  resourceName?: string | null;
  status: AuditStatus;
  correlationId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  errorMessage?: string | null;
  durationMs?: number | null;
}

export interface AuditLogDetailResponseDto extends AuditLogResponseDto {
  changes?: Record<string, { old: unknown; new: unknown }> | null;
  metadata?: Record<string, unknown> | null;
  requestId?: string | null;
  relatedEvents: AuditLogResponseDto[];
}

export interface AuditEventTypesQueryDto {
  actorType?: ActorType;
  actorId?: string;
  resourceType?: string;
  resourceId?: string;
  status?: AuditStatus;
  correlationId?: string;
  ipAddress?: string;
  from?: string;
  to?: string;
  search?: string;
}

export interface EventTypeDto {
  value: string;
  count: number;
}

export interface AuditEventTypesResponseDto {
  eventTypes: EventTypeDto[];
}
