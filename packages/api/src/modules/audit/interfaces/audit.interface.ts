import type { ClsStore } from 'nestjs-cls';

import { ActorType, AuditStatus } from '../constants/audit.constants';

export interface AuditLogPayload {
  actorId?: string;
  impersonatorId?: string | null;
  actorType: ActorType;
  eventType: string;
  resourceType: string;
  resourceId: string;
  resourceName?: string;
  changes?: Record<string, { old: unknown; new: unknown }>;
  metadata?: Record<string, unknown>;
  correlationId?: string;
  status?: AuditStatus;
  errorMessage?: string;
  durationMs?: number;
}

export interface AuditContext extends ClsStore {
  correlationId: string;
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
  userId?: string;
  impersonatorId?: string;
}

export interface AuditMetadata {
  eventType: string;
  resourceType: string;
}
