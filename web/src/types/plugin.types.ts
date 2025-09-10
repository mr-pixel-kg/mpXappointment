export enum ConflictResolution {
  ERROR = "ERROR",
  SKIP = "SKIP",
  IGNORE = "IGNORE",
}

export type PluginFieldType =
  | "text"
  | "password"
  | "email"
  | "url"
  | "number"
  | "boolean"
  | "select"
  | "multiselect";

export type HealthStatus = "healthy" | "degraded" | "unhealthy" | "unknown";

export interface PluginConfigurationSchema {
  version: string;
  fields: PluginConfigField[];
}

export interface PluginConfigField {
  key: string;
  type: PluginFieldType;
  label: string;
  description?: string;
  required: boolean;
  defaultValue?: any;
  placeholder?: string;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    options?: Array<{ value: any; label: string }>;
  };
  sensitive?: boolean;
  group?: string;
}

export interface PluginInfo {
  name: string;
  version: string;
  supportedFeatures: string[];
  organizationSchema?: PluginConfigurationSchema;
  calendarSchema?: PluginConfigurationSchema;
}

export interface PluginConfig {
  id: string;
  pluginName: string;
  pluginVersion?: string;
  organizationId: string;
  credentials: Record<string, any>;
  settings: Record<string, any>;
  metadata?: Record<string, any>;
  enabled: boolean;
  lastError?: string;
  lastErrorAt?: string;
  retryCount: number;
  maxRetries: number;
  healthStatus: HealthStatus;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarPluginConfig {
  id: string;
  pluginName: string;
  pluginVersion?: string;
  calendarId: string;
  organizationId: string;
  organizationPluginConfigId?: string;
  credentials: Record<string, any>;
  settings: Record<string, any>;
  conflictResolution: ConflictResolution;
  metadata?: Record<string, any>;
  enabled: boolean;
  lastError?: string;
  lastErrorAt?: string;
  retryCount: number;
  maxRetries: number;
  healthStatus: HealthStatus;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePluginConfigPayload {
  pluginName: string;
  pluginVersion?: string;
  credentials: Record<string, any>;
  settings?: Record<string, any>;
  metadata?: Record<string, any>;
  enabled?: boolean;
  maxRetries?: number;
  createdBy?: string;
}

export interface CreateCalendarPluginConfigPayload {
  pluginName: string;
  pluginVersion?: string;
  credentials?: Record<string, any>;
  settings: Record<string, any>;
  conflictResolution?: ConflictResolution;
  metadata?: Record<string, any>;
  enabled?: boolean;
  maxRetries?: number;
}

export interface UpdatePluginConfigPayload {
  pluginVersion?: string;
  credentials?: Record<string, any>;
  settings?: Record<string, any>;
  metadata?: Record<string, any>;
  enabled?: boolean;
  maxRetries?: number;
  createdBy?: string;
}

export interface UpdateCalendarPluginConfigPayload {
  pluginVersion?: string;
  credentials?: Record<string, any>;
  settings?: Record<string, any>;
  conflictResolution?: ConflictResolution;
  metadata?: Record<string, any>;
  enabled?: boolean;
  maxRetries?: number;
}

export interface TestPluginConnectionResponse {
  success: boolean;
  message: string;
  testedAt: string;
}

export interface PluginHealthDetail {
  component: string;
  status: "ok" | "warning" | "error";
  message: string;
  responseTime?: number;
}

export interface PluginHealth {
  pluginName: string;
  health: {
    isHealthy: boolean;
    status: HealthStatus;
    lastCheckedAt: string;
    uptime?: number;
    responseTime?: number;
    errorRate?: number;
    details?: PluginHealthDetail[];
  };
}
export interface PluginMetrics {
  pluginName: string;
  organizationId: string;
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  averageResponseTime: number;
  lastSyncAt?: string;
  errorRate: number;
  uptime: number;
  operationsCount: {
    create: number;
    update: number;
    delete: number;
    fetch: number;
    availability?: number;
  };
  customMetrics?: Record<string, any>;
}

export interface PluginHealthSummary {
  totalPlugins: number;
  healthyPlugins: number;
  degradedPlugins: number;
  unhealthyPlugins: number;
  unknownPlugins: number;
  totalSyncs: number;
  successRate: number;
  averageResponseTime: number;
}

export interface PluginServiceState {
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
}

export interface PluginActivityLog {
  id: string;
  pluginName: string;
  appointmentId: string;
  externalId?: string;
  operationType: "create" | "update" | "delete" | "fetch";
  syncStatus: "success" | "failure" | "warning" | "pending" | "retrying";
  message?: string;
  errors?: string[];
  warnings?: string[];
  metadata?: Record<string, any>;
  responseTimeMs?: number;
  retryAttempt: number;
  createdAt: string;
}
