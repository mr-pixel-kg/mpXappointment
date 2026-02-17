export enum MonitorStatus {
  UP = 'up',
  DOWN = 'down',
  PENDING = 'pending',
  MAINTENANCE = 'maintenance',
  UNKNOWN = 'unknown',
}

export enum OverallStatus {
  OPERATIONAL = 'operational',
  DEGRADED = 'degraded',
  PARTIAL_OUTAGE = 'partial_outage',
  MAJOR_OUTAGE = 'major_outage',
  MAINTENANCE = 'maintenance',
  UNKNOWN = 'unknown',
}

export enum IncidentStyle {
  INFO = 'info',
  WARNING = 'warning',
  DANGER = 'danger',
  PRIMARY = 'primary',
}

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
  lastUpdated: Date;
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
  lastCheck: Date | null;
  responseTime: number | null;
  tags: string[];
}

export interface Incident {
  id: string;
  title: string;
  content: string;
  style: IncidentStyle;
  createdAt: Date;
  updatedAt: Date | null;
}

export interface Maintenance {
  id: string;
  title: string;
  description: string;
  status: string;
  startDate: Date | null;
  endDate: Date | null;
}

export interface StatusOverview extends StatusSummary {
  monitorsList: Monitor[];
  incidents: Incident[];
  maintenances: Maintenance[];
}

export interface Heartbeat {
  monitorId: string;
  timestamp: Date;
  status: MonitorStatus;
  responseTime: number | null;
  message: string | null;
}
