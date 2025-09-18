import { AppointmentSyncDto } from '../dto/appointment-sync.dto';
import { PluginHealthStatus } from '../dto/plugin-health-status.dto';
import { SyncResult } from '../dto/sync-result.dto';
import { PluginMetrics } from '../dto/plugin-metrics.dto';

export interface Plugin {
  readonly name: string;
  readonly version: string;
  readonly type: PluginType;
  readonly supportedFeatures: PluginFeature[];

  initialize(config: PluginConfiguration): Promise<void> | void;
  validateConfiguration(
    config: PluginConfiguration,
  ): Promise<ValidationResult> | ValidationResult;

  createAppointment(
    appointment: AppointmentSyncDto,
    config?: PluginConfiguration,
  ): Promise<SyncResult>;
  updateAppointment(
    appointmentId: string,
    appointment: AppointmentSyncDto,
    config?: PluginConfiguration,
  ): Promise<SyncResult>;
  deleteAppointment(
    appointmentId: string,
    config?: PluginConfiguration,
    externalId?: string,
  ): Promise<SyncResult>;
  fetchAppointments(
    fromDate: Date,
    toDate: Date,
    options?: FetchOptions,
    config?: PluginConfiguration,
  ): Promise<AppointmentSyncDto[]> | AppointmentSyncDto[];
  checkAvailability(
    fromDate: Date,
    toDate: Date,
    userEmail?: string,
    config?: PluginConfiguration,
  ): Promise<AvailabilitySlot[]> | AvailabilitySlot[];

  getHealthStatus(
    config?: PluginConfiguration,
  ): Promise<PluginHealthStatus> | PluginHealthStatus;
  getMetrics(
    config?: PluginConfiguration,
  ): Promise<PluginMetrics> | PluginMetrics;
  testConnection(config?: PluginConfiguration): Promise<boolean> | boolean;
  teardown(): Promise<void> | void;

  getOrganizationConfigurationSchema?(): PluginConfigurationSchema;
  getCalendarConfigurationSchema?(): PluginConfigurationSchema;
}

export interface PluginConfiguration {
  organizationId: string;
  calendarId?: string;
  userEmail?: string;
  credentials: Record<string, any>;
  settings: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface FetchOptions {
  includePrivate?: boolean;
  includeRecurring?: boolean;
  maxResults?: number;
  userEmail?: string;
}

export interface AvailabilitySlot {
  start: Date;
  end: Date;
  status: 'free' | 'busy' | 'tentative' | 'out-of-office';
  subject?: string;
}

export interface PluginConfigurationSchema {
  fields: PluginConfigField[];
}

export interface PluginConfigField {
  key: string;
  type:
    | 'text'
    | 'password'
    | 'email'
    | 'url'
    | 'number'
    | 'boolean'
    | 'select'
    | 'multiselect';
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

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export enum ConflictResolution {
  ERROR = 'error',
  SKIP = 'skip',
  IGNORE = 'ignore',
}

export enum PluginType {
  CALENDAR = 'calendar',
  STATUS = 'status',
  NOTIFICATION = 'notification',
  INTEGRATION = 'integration',
}

export enum PluginFeature {
  CREATE_APPOINTMENT = 'create_appointment',
  UPDATE_APPOINTMENT = 'update_appointment',
  DELETE_APPOINTMENT = 'delete_appointment',
  FETCH_APPOINTMENTS = 'fetch_appointments',
  CHECK_AVAILABILITY = 'check_availability',
  RECURRING_APPOINTMENTS = 'recurring_appointments',
  ATTENDEE_MANAGEMENT = 'attendee_management',
  WEBHOOK_SUPPORT = 'webhook_support',
  REAL_TIME_SYNC = 'real_time_sync',
}
