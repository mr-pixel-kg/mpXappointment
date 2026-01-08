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
  },
  SESSION: {
    CREATED: 'session.created',
    REFRESHED: 'session.refreshed',
    INVALIDATED: 'session.invalidated',
  },
} as const;

export const AUDIT_METADATA_KEY = 'audit';
