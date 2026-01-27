import { ActorType, AuditStatus } from '../../modules/audit/constants/audit.constants';
import type { AuditLog } from '../../modules/audit/entities/audit-log.entity';

let auditLogIdCounter = 0;

export const resetAuditLogFactory = () => {
  auditLogIdCounter = 0;
};

export const createMockAuditLog = (overrides: Partial<AuditLog> = {}): AuditLog => {
  const id = overrides.id ?? `audit-log-${++auditLogIdCounter}`;
  const now = new Date();

  return {
    id,
    actor: 'actor' in overrides ? overrides.actor : undefined,
    actorType: overrides.actorType ?? ActorType.USER,
    eventType: overrides.eventType ?? 'user.login',
    resourceType: overrides.resourceType ?? 'user',
    resourceId: overrides.resourceId ?? `resource-${auditLogIdCounter}`,
    resourceName: 'resourceName' in overrides ? overrides.resourceName : undefined,
    changes: 'changes' in overrides ? overrides.changes : undefined,
    metadata: 'metadata' in overrides ? overrides.metadata : undefined,
    correlationId: overrides.correlationId ?? `correlation-${auditLogIdCounter}`,
    requestId: 'requestId' in overrides ? overrides.requestId : undefined,
    ipAddress: 'ipAddress' in overrides ? overrides.ipAddress : '127.0.0.1',
    userAgent: 'userAgent' in overrides ? overrides.userAgent : 'Test Agent',
    status: overrides.status ?? AuditStatus.SUCCESS,
    errorMessage: 'errorMessage' in overrides ? overrides.errorMessage : undefined,
    durationMs: 'durationMs' in overrides ? overrides.durationMs : undefined,
    createdAt: overrides.createdAt ?? now,
    deletedAt: 'deletedAt' in overrides ? overrides.deletedAt : undefined,
  } as AuditLog;
};

export const createFailedAuditLog = (overrides: Partial<AuditLog> = {}): AuditLog => {
  return createMockAuditLog({
    status: AuditStatus.FAILURE,
    errorMessage: 'Something went wrong',
    ...overrides,
  });
};
