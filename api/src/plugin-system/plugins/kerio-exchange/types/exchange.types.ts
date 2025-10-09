export interface ExchangeAppointmentData {
  id?: string;
  subject: string;
  start: Date;
  end: Date;
  location?: string;
  body?: string;
  showAs: 'free' | 'busy' | 'tentative' | 'out-of-office';
  sensitivity?: 'normal' | 'personal' | 'private' | 'confidential';
  attendees?: Array<{
    email: string;
    name?: string;
    type?: 'required' | 'optional';
  }>;
}

export interface ExchangeMetrics {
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

export interface ConflictInfo {
  hasConflict: boolean;
  conflictingAppointments: Array<{
    subject: string;
    start: Date;
    end: Date;
    organizer?: string;
  }>;
  conflictType: 'none' | 'partial' | 'complete';
}

export interface SyncOperation {
  success: boolean;
  exchangeId?: string;
  changeKey?: string;
  message?: string;
  errors?: string[];
}
