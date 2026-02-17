export const PluginScope = {
  ORGANIZATION: 'organization',
  CALENDAR: 'calendar',
} as const;
export type PluginScope = (typeof PluginScope)[keyof typeof PluginScope];

export const PluginCapability = {
  EVENT_HANDLER: 'EVENT_HANDLER',
  DATA_PROVIDER: 'DATA_PROVIDER',
} as const;
export type PluginCapability = (typeof PluginCapability)[keyof typeof PluginCapability];

export const PluginEventType = {
  APPOINTMENT_CREATED: 'appointment.created',
  APPOINTMENT_CONFIRMED: 'appointment.confirmed',
  APPOINTMENT_CANCELLED: 'appointment.cancelled',
  APPOINTMENT_UPDATED: 'appointment.updated',
} as const;
export type PluginEventType = (typeof PluginEventType)[keyof typeof PluginEventType];

export const DataProviderType = {
  CALENDAR_AVAILABILITY: 'CALENDAR_AVAILABILITY',
  CALENDAR_EVENTS: 'CALENDAR_EVENTS',
} as const;
export type DataProviderType = (typeof DataProviderType)[keyof typeof DataProviderType];

export const PluginId = {
  MICROSOFT_CALENDAR: 'microsoft-calendar',
} as const;
export type PluginId = (typeof PluginId)[keyof typeof PluginId];

export interface PluginManifestResponseDto {
  id: string;
  name: string;
  version: string;
  author: string;
  description?: string;
  longDescription?: string;
  scopes: PluginScope[];
  capabilities: PluginCapability[];
  handledEvents: PluginEventType[];
  providedData: DataProviderType[];
  configSchema?: PluginConfigSchema;
  iconUrl?: string;
}

export interface PluginListItemDto {
  manifest: PluginManifestResponseDto;
  isProvisioned: boolean;
  isEnabled: boolean;
  config?: Record<string, unknown>;
  installationCount?: number;
}

export interface PluginConfigDto {
  id: string;
  pluginId: string;
  isProvisioned: boolean;
  isEnabled: boolean;
  config: Record<string, unknown>;
  manifest?: PluginManifestResponseDto;
  createdAt: string;
  updatedAt: string;
}

export interface ConfigureOrgPluginDto {
  config?: Record<string, unknown>;
  isEnabled?: boolean;
}

export interface InstallCalendarPluginDto {
  config?: Record<string, unknown>;
}

export interface UpdateCalendarPluginDto {
  config?: Record<string, unknown>;
  isEnabled?: boolean;
}

export const ConfigFieldType = {
  STRING: 'string',
  NUMBER: 'number',
  BOOLEAN: 'boolean',
  OBJECT: 'object',
  ARRAY: 'array',
  ENUM: 'enum',
  OAUTH: 'oauth',
  TEXTAREA: 'textarea',
  CHECKBOX: 'checkbox',
  RADIO: 'radio',
  SLIDER: 'slider',
  STEPPER: 'stepper',
  URL: 'url',
  TEMPLATE: 'template',
} as const;
export type ConfigFieldType = (typeof ConfigFieldType)[keyof typeof ConfigFieldType];

export interface ConfigFieldOption {
  value: string;
  label: string;
  description?: string;
}

export interface DynamicOptionsConfig {
  type: string;
  dependsOn?: string[];
}

export interface OAuthFieldStatus {
  connected: boolean;
  email?: string;
  connectedAt?: string;
}

export interface TemplateVariable {
  key: string;
  label: string;
  group?: string;
}

export interface ConfigField {
  type: ConfigFieldType;
  label?: string;
  required?: boolean;
  secret?: boolean;
  description?: string;
  default?: unknown;
  inheritsFrom?: string;
  options?: ConfigFieldOption[];
  dynamicOptions?: DynamicOptionsConfig;
  allowCustomValue?: boolean;
  oauthProvider?: string;
  oauthStatus?: OAuthFieldStatus;
  group?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  rows?: number;
  suffix?: string;
  hidden?: boolean;
  visibleWhen?: Record<string, unknown>;
  variables?: TemplateVariable[];
}

export type ConfigSchema = Record<string, ConfigField>;

export interface PluginConfigSchema {
  organization?: ConfigSchema;
  calendar?: ConfigSchema;
}

export const PluginContext = {
  ORGANIZATION: 'organization',
  CALENDAR: 'calendar',
} as const;
export type PluginContext = (typeof PluginContext)[keyof typeof PluginContext];

export interface PluginContextIds {
  organizationId: string;
  calendarId?: string;
}
