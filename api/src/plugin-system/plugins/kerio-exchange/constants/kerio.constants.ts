export const KERIO_CONSTANTS = {
  PLUGIN_ID: 'kerio-exchange',
  PLUGIN_NAME: 'Kerio Exchange Calendar Sync',
  PLUGIN_VERSION: '4.0.0',
  PLUGIN_DESCRIPTION:
    'Synchronize calendars with Kerio Connect and automatically exclude time slots that conflict with your existing calendar schedule',
  PLUGIN_AUTHOR: 'mpXappointment Team',
  DEFAULT_TIMEOUT: 30000,
  DEFAULT_MAX_RETRIES: 3,
  MAX_FETCH_DAYS: 365,
  CACHE_TTL: 3600,
} as const;


export const KERIO_ERROR_CODES = {
  CONNECTION_FAILED: 'KERIO_CONNECTION_FAILED',
  AUTHENTICATION_FAILED: 'KERIO_AUTH_FAILED',
  MAILBOX_ACCESS_DENIED: 'KERIO_MAILBOX_ACCESS_DENIED',
  APPOINTMENT_NOT_FOUND: 'KERIO_APPOINTMENT_NOT_FOUND',
  CONFLICT_DETECTED: 'KERIO_CONFLICT_DETECTED',
  INVALID_CONFIGURATION: 'KERIO_INVALID_CONFIG',
  RATE_LIMIT_EXCEEDED: 'KERIO_RATE_LIMIT',
  TIMEOUT_ERROR: 'KERIO_TIMEOUT',
  INVALID_EXTERNAL_ID: 'KERIO_INVALID_EXTERNAL_ID',
} as const;

export const STORAGE_KEYS = {
  APPOINTMENT_MAPPING: 'appointment:mapping',
  SYNC_STATS: 'sync:stats',
  LAST_SYNC: 'sync:last',
  CONNECTION_STATUS: 'connection:status',
  ERROR_COUNT: 'error:count',
} as const;
