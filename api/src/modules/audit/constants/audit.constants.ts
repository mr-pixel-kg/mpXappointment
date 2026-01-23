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
    QUEUED: 'mail.queued',
    RETRYING: 'mail.retrying',
    DEAD_LETTERED: 'mail.dead_lettered',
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
    ADMIN_UPDATED: 'user.admin_updated',
    ADMIN_DELETED: 'user.admin_deleted',
    ADMIN_PASSWORD_RESET: 'user.admin_password_reset',
    ADMIN_SESSIONS_INVALIDATED: 'user.admin_sessions_invalidated',
    AVATAR_UPLOADED: 'user.avatar_uploaded',
    AVATAR_DELETED: 'user.avatar_deleted',
  },
  SESSION: {
    CREATED: 'session.created',
    REFRESHED: 'session.refreshed',
    INVALIDATED: 'session.invalidated',
    REVOKED: 'session.revoked',
    OTHERS_REVOKED: 'session.others_revoked',
  },
  ORGANIZATION: {
    CREATED: 'organization.created',
    UPDATED: 'organization.updated',
    DELETED: 'organization.deleted',
    OWNERSHIP_TRANSFERRED: 'organization.ownership_transferred',
    LOGO_UPLOADED: 'organization.logo_uploaded',
    LOGO_DELETED: 'organization.logo_deleted',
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
  CALENDAR: {
    CREATED: 'calendar.created',
    UPDATED: 'calendar.updated',
    DELETED: 'calendar.deleted',
    MEMBER_ADDED: 'calendar.member_added',
    MEMBER_UPDATED: 'calendar.member_updated',
    MEMBER_REMOVED: 'calendar.member_removed',
    MEMBER_LEFT: 'calendar.member_left',
    AVATAR_UPLOADED: 'calendar.avatar_uploaded',
    AVATAR_DELETED: 'calendar.avatar_deleted',
  },
  CALENDAR_AVAILABILITY: {
    SCHEDULE_CREATED: 'calendar_availability.schedule_created',
    SCHEDULE_DELETED: 'calendar_availability.schedule_deleted',
    SCHEDULES_BULK_SET: 'calendar_availability.schedules_bulk_set',
    OVERRIDE_CREATED: 'calendar_availability.override_created',
    OVERRIDE_UPDATED: 'calendar_availability.override_updated',
    OVERRIDE_DELETED: 'calendar_availability.override_deleted',
  },
  FORM: {
    CREATED: 'form.created',
    UPDATED: 'form.updated',
    DELETED: 'form.deleted',
    MEMBER_ADDED: 'form.member_added',
    MEMBER_UPDATED: 'form.member_updated',
    MEMBER_REMOVED: 'form.member_removed',
    MEMBER_LEFT: 'form.member_left',
    SCHEMA_UPDATED: 'form.schema_updated',
  },
  CALENDAR_FORM: {
    ATTACHED: 'calendar_form.attached',
    UPDATED: 'calendar_form.updated',
    DETACHED: 'calendar_form.detached',
  },
  FORM_SUBMISSION: {
    CREATED: 'form_submission.created',
    STATUS_UPDATED: 'form_submission.status_updated',
    DELETED: 'form_submission.deleted',
  },
  APPOINTMENT: {
    CREATED: 'appointment.created',
    CONFIRMED: 'appointment.confirmed',
    CANCELLED: 'appointment.cancelled',
    UPDATED: 'appointment.updated',
  },
  PLUGIN: {
    EXECUTED: 'plugin.executed',
    FAILED: 'plugin.failed',
    CONFIGURED: 'plugin.configured',
    ADDED_TO_CALENDAR: 'plugin.added_to_calendar',
    REMOVED_FROM_CALENDAR: 'plugin.removed_from_calendar',
  },
  QUOTA: {
    CREATED: 'quota.created',
    UPDATED: 'quota.updated',
    DELETED: 'quota.deleted',
    PLUGIN_ADDED: 'quota.plugin_added',
    PLUGIN_UPDATED: 'quota.plugin_updated',
    PLUGIN_REMOVED: 'quota.plugin_removed',
  },
  MEDIA: {
    UPLOADED: 'media.uploaded',
    DELETED: 'media.deleted',
  },
} as const;

export const AUDIT_METADATA_KEY = 'audit';
