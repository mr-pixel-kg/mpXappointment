export const OverallStatus = {
  OPERATIONAL: 'operational',
  DEGRADED: 'degraded',
  PARTIAL_OUTAGE: 'partial_outage',
  MAJOR_OUTAGE: 'major_outage',
  MAINTENANCE: 'maintenance',
  UNKNOWN: 'unknown',
} as const;
export type OverallStatus = (typeof OverallStatus)[keyof typeof OverallStatus];

export const MonitorStatus = {
  UP: 'up',
  DOWN: 'down',
  PENDING: 'pending',
  MAINTENANCE: 'maintenance',
  UNKNOWN: 'unknown',
} as const;
export type MonitorStatus = (typeof MonitorStatus)[keyof typeof MonitorStatus];

export const IncidentStyle = {
  INFO: 'info',
  WARNING: 'warning',
  DANGER: 'danger',
  PRIMARY: 'primary',
} as const;
export type IncidentStyle = (typeof IncidentStyle)[keyof typeof IncidentStyle];

export interface MonitorCounts {
  total: number;
  up: number;
  down: number;
  pending: number;
  maintenance: number;
}

export interface StatusSummary {
  status: OverallStatus;
  statusText: string;
  lastUpdated: string;
  monitors: MonitorCounts;
  activeIncidents: number;
  scheduledMaintenances: number;
}

export interface Monitor {
  id: string;
  name: string;
  type: string;
  status: MonitorStatus;
  uptimePercentage: number;
  lastCheck: string | null;
  responseTime: number | null;
  tags: string[];
}

export interface Incident {
  id: string;
  title: string;
  content: string;
  style: IncidentStyle;
  createdAt: string;
  updatedAt: string | null;
}

export interface Maintenance {
  id: string;
  title: string;
  description: string;
  status: string;
  startDate?: string | null;
  endDate?: string | null;
}

export interface StatusOverview extends StatusSummary {
  monitorsList: Monitor[];
  incidents: Incident[];
  maintenances: Maintenance[];
}

export interface Heartbeat {
  monitorId: string;
  timestamp: string;
  status: MonitorStatus;
  responseTime: number | null;
  message: string | null;
}
