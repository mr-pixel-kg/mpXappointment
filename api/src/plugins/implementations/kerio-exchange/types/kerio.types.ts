import { ConflictResolution } from '@/plugins/interfaces/plugin.interface';

export interface KerioConfig {
  username: string;
  password: string;
  serverUrl: string;
  timeout?: number;
  maxRetries?: number;
  targetMailbox?: string;
  customUserAgent?: string;
}

export interface KerioSettings {
  timeout?: number;
  maxRetries?: number;
  targetMailbox?: string;
  conflictResolution: ConflictResolution;
  customUserAgent?: string;
}

export interface KerioMetrics {
  connectionAttempts: number;
  connectionFailures: number;
  lastConnectionError?: string;
  lastConnectionAt?: Date;
  operationCounts: {
    create: number;
    update: number;
    delete: number;
    fetch: number;
    availability: number;
  };
  errorRate: number;
  averageResponseTime: number;
}

export interface KerioAppointmentToken {
  token: string;
  hash: string;
}

export interface KerioSyncResult {
  success: boolean;
  exchangeId?: string;
  changeKey?: string;
  message?: string;
  errors?: string[];
}

export interface KerioHealthDetails {
  connection: boolean;
  authentication: boolean;
  mailboxAccess: boolean;
  lastError?: string;
  responseTime?: number;
}

export interface EwsAppointmentData {
  id?: string;
  subject: string;
  start: Date;
  end: Date;
  location?: string;
  body?: string;
  showAs: 'free' | 'busy' | 'tentative' | 'out-of-office';
  attendees?: Array<{
    email: string;
    name?: string;
  }>;
}
