import { PluginConfigurationSchema } from '../../../interfaces/plugin.interface';

export const KERIO_CONSTANTS = {
  PLUGIN_NAME: 'kerio-exchange',
  PLUGIN_VERSION: '3.0.0',
  DEFAULT_TIMEOUT: 30000,
  DEFAULT_MAX_RETRIES: 3,
  MAX_FETCH_DAYS: 365,
  HEALTH_CHECK_INTERVAL: 300000, // 5 minutes
  SYNC_TOKEN_PREFIX: 'mpXappointment Sync Token:',
  IGNORE_MARKER: 'mpxignore',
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
} as const;

export const ORGANIZATION_CONFIGURATION_SCHEMA: PluginConfigurationSchema = {
  fields: [
    {
      key: 'username',
      type: 'email',
      label: 'Exchange Username/Email',
      description: 'Exchange account username or email address',
      required: true,
      placeholder: 'user@company.com',
      sensitive: false,
      group: 'credentials',
    },
    {
      key: 'password',
      type: 'password',
      label: 'Exchange Password',
      description: 'Exchange account password',
      required: true,
      sensitive: true,
      group: 'credentials',
    },
    {
      key: 'serverUrl',
      type: 'url',
      label: 'Exchange Server URL',
      description: 'EWS endpoint URL for Exchange server',
      required: true,
      placeholder: 'https://mail.company.com/EWS/Exchange.asmx',
      sensitive: false,
      group: 'credentials',
    },
    {
      key: 'timeout',
      type: 'number',
      label: 'Connection Timeout (ms)',
      description: 'Timeout for Exchange server connections',
      required: false,
      defaultValue: KERIO_CONSTANTS.DEFAULT_TIMEOUT,
      validation: { min: 5000, max: 120000 },
      group: 'settings',
    },
    {
      key: 'maxRetries',
      type: 'number',
      label: 'Maximum Retries',
      description: 'Maximum number of retry attempts for failed operations',
      required: false,
      defaultValue: KERIO_CONSTANTS.DEFAULT_MAX_RETRIES,
      validation: { min: 0, max: 10 },
      group: 'settings',
    },
  ],
};

export const CALENDAR_CONFIGURATION_SCHEMA: PluginConfigurationSchema = {
  fields: [
    {
      key: 'targetMailbox',
      type: 'email',
      label: 'Target Mailbox',
      description: 'Email address of the mailbox to sync appointments with',
      required: true,
      placeholder: 'calendar@company.com',
      sensitive: false,
      group: 'calendar-settings',
    },
    {
      key: 'conflictResolution',
      type: 'select',
      label: 'Conflict Resolution',
      description: 'How to handle conflicting appointments',
      required: false,
      defaultValue: 'skip',
      validation: {
        options: [
          { value: 'skip', label: 'Skip conflicting appointments' },
          { value: 'ignore', label: 'Ignore conflicting appointments' },
          { value: 'error', label: 'Error and cancel it' },
        ],
      },
      group: 'calendar-settings',
    },
    {
      key: 'customUserAgent',
      type: 'text',
      label: 'Custom User Agent',
      description: 'Custom User-Agent string for EWS requests (optional)',
      required: false,
      placeholder: 'mpXappointment-kerio/3.0.0',
      group: 'advanced',
    },
  ],
};
