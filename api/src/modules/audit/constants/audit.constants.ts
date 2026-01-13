export enum ActorType {
  USER = 'user',
  SYSTEM = 'system',
  SERVICE = 'service',
}

export enum AuditStatus {
  SUCCESS = 'success',
  FAILURE = 'failure',
}

export const EventTypes = {
  MAIL: {
    SENT: 'mail.sent',
    FAILED: 'mail.failed',
  },
  USER: {
    LOGIN: 'user.login',
    LOGOUT: 'user.logout',
    REGISTERED: 'user.registered',
    PASSWORD_RESET: 'user.password_reset',
    PASSWORD_CHANGED: 'user.password_changed',
    EMAIL_VERIFIED: 'user.email_verified',
    PROFILE_UPDATED: 'user.profile_updated',
    DELETED: 'user.deleted',
  },
  SESSION: {
    CREATED: 'session.created',
    REFRESHED: 'session.refreshed',
    INVALIDATED: 'session.invalidated',
  },
  ORGANIZATION: {
    CREATED: 'organization.created',
    UPDATED: 'organization.updated',
    DELETED: 'organization.deleted',
    OWNERSHIP_TRANSFERRED: 'organization.ownership_transferred',
  },
  MEMBERSHIP: {
    CREATED: 'membership.created',
    UPDATED: 'membership.updated',
    REMOVED: 'membership.removed',
    LEFT: 'membership.left',
  },
  INVITATION: {
    CREATED: 'invitation.created',
    ACCEPTED: 'invitation.accepted',
    REVOKED: 'invitation.revoked',
    EXPIRED: 'invitation.expired',
  },
} as const;

export const AUDIT_METADATA_KEY = 'audit';
