import type {
  Heartbeat,
  Incident,
  Maintenance,
  Monitor,
  StatusSummary,
} from '../interfaces/status.interface';

export interface StatusProvider {
  getStatusSummary(): Promise<StatusSummary>;
  getMonitors(): Promise<Monitor[]>;
  getMonitor(id: string): Promise<Monitor | null>;
  getIncidents(): Promise<Incident[]>;
  getMaintenances(): Promise<Maintenance[]>;
  getHeartbeats(monitorId?: string): Promise<Heartbeat[]>;
  verify(): Promise<boolean>;
}
