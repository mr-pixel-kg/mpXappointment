import { Logger } from '@nestjs/common';

import {
  Heartbeat,
  Incident,
  IncidentStyle,
  Maintenance,
  Monitor,
  MonitorStatus,
  OverallStatus,
  StatusSummary,
} from '../interfaces/status.interface';
import type { StatusProvider } from './status-provider.interface';

export interface UptimeKumaConfig {
  baseUrl: string;
  slug: string;
  timeout: number;
}

interface UKStatusPageResponse {
  config: {
    slug: string;
    title: string;
    description: string;
    published: boolean;
    showTags: boolean;
  };
  incidents: UKIncident[];
  publicGroupList: UKPublicGroup[];
  maintenanceList: UKMaintenance[];
}

interface UKPublicGroup {
  id: number;
  name: string;
  weight: number;
  monitorList: UKMonitor[];
}

interface UKMonitor {
  id: number;
  name: string;
  type: string;
  tags: Array<{ name: string }>;
}

interface UKHeartbeatResponse {
  heartbeatList: Record<string, UKHeartbeat[]>;
  uptimeList: Record<string, number>;
}

interface UKHeartbeat {
  status: 0 | 1 | 2 | 3;
  time: string;
  msg: string;
  ping: number | null;
}

interface UKIncident {
  id: number;
  title: string;
  content: string;
  style: 'info' | 'warning' | 'danger' | 'primary';
  pin: number;
  createdDate: string;
  lastUpdatedDate: string | null;
}

interface UKMaintenanceTimeslot {
  startDate: string;
  endDate: string;
}

interface UKMaintenance {
  id: number;
  title: string;
  description: string;
  status: string;
  strategy: string;
  dateRange: [string, string] | [];
  timeslotList: UKMaintenanceTimeslot[];
}

function parseAsUtc(dateString: string): Date {
  if (dateString.includes('Z') || dateString.includes('+') || dateString.includes('T')) {
    return new Date(dateString);
  }
  return new Date(dateString.replace(' ', 'T') + 'Z');
}

export class UptimeKumaProvider implements StatusProvider {
  private readonly logger = new Logger(UptimeKumaProvider.name);
  private readonly baseUrl: string;
  private readonly slug: string;
  private readonly timeout: number;

  constructor(config: UptimeKumaConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.slug = config.slug;
    this.timeout = config.timeout;
  }

  private async fetchApi<T>(endpoint: string): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return (await response.json()) as T;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async verify(): Promise<boolean> {
    try {
      const response = await this.fetchApi<UKStatusPageResponse>(`/api/status-page/${this.slug}`);
      return response.config?.published === true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Uptime Kuma verification failed: ${errorMessage}`);
      return false;
    }
  }

  async getStatusSummary(): Promise<StatusSummary> {
    const [statusPage, heartbeats] = await Promise.all([
      this.fetchApi<UKStatusPageResponse>(`/api/status-page/${this.slug}`),
      this.fetchApi<UKHeartbeatResponse>(`/api/status-page/heartbeat/${this.slug}`),
    ]);

    const monitors = this.extractMonitors(statusPage, heartbeats);
    const monitorCounts = {
      total: monitors.length,
      up: monitors.filter((m) => m.status === MonitorStatus.UP).length,
      down: monitors.filter((m) => m.status === MonitorStatus.DOWN).length,
      pending: monitors.filter((m) => m.status === MonitorStatus.PENDING).length,
      maintenance: monitors.filter((m) => m.status === MonitorStatus.MAINTENANCE).length,
    };

    const incidents = statusPage.incidents || [];
    const overallStatus = this.calculateOverallStatus(monitorCounts, incidents);

    return {
      status: overallStatus,
      statusText: this.getStatusText(overallStatus),
      lastUpdated: new Date(),
      monitors: monitorCounts,
      activeIncidents: incidents.length,
      scheduledMaintenances: statusPage.maintenanceList?.length || 0,
    };
  }

  async getMonitors(): Promise<Monitor[]> {
    const [statusPage, heartbeats] = await Promise.all([
      this.fetchApi<UKStatusPageResponse>(`/api/status-page/${this.slug}`),
      this.fetchApi<UKHeartbeatResponse>(`/api/status-page/heartbeat/${this.slug}`),
    ]);

    return this.extractMonitors(statusPage, heartbeats);
  }

  async getMonitor(id: string): Promise<Monitor | null> {
    const monitors = await this.getMonitors();
    return monitors.find((m) => m.id === id) || null;
  }

  async getIncidents(): Promise<Incident[]> {
    const statusPage = await this.fetchApi<UKStatusPageResponse>(`/api/status-page/${this.slug}`);

    return (statusPage.incidents || []).map((incident) => this.mapIncident(incident));
  }

  async getMaintenances(): Promise<Maintenance[]> {
    const statusPage = await this.fetchApi<UKStatusPageResponse>(`/api/status-page/${this.slug}`);

    return (statusPage.maintenanceList || []).map((m) => this.mapMaintenance(m));
  }

  async getHeartbeats(monitorId?: string): Promise<Heartbeat[]> {
    const heartbeats = await this.fetchApi<UKHeartbeatResponse>(
      `/api/status-page/heartbeat/${this.slug}`,
    );

    const result: Heartbeat[] = [];

    for (const [id, beats] of Object.entries(heartbeats.heartbeatList)) {
      if (monitorId && id !== monitorId) continue;

      for (const beat of beats.slice(-100)) {
        result.push({
          monitorId: id,
          timestamp: parseAsUtc(beat.time),
          status: this.mapHeartbeatStatus(beat.status),
          responseTime: beat.ping,
          message: beat.msg || null,
        });
      }
    }

    return result.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  private extractMonitors(
    statusPage: UKStatusPageResponse,
    heartbeats: UKHeartbeatResponse,
  ): Monitor[] {
    const monitors: Monitor[] = [];

    for (const group of statusPage.publicGroupList || []) {
      for (const monitor of group.monitorList || []) {
        const id = String(monitor.id);
        const beats = heartbeats.heartbeatList[id] || [];
        const latestBeat = beats[beats.length - 1];
        const uptime = heartbeats.uptimeList[id] ?? 0;

        monitors.push({
          id,
          name: monitor.name,
          type: monitor.type,
          status: latestBeat ? this.mapHeartbeatStatus(latestBeat.status) : MonitorStatus.UNKNOWN,
          uptimePercentage: Math.round(uptime * 10000) / 100,
          lastCheck: latestBeat ? parseAsUtc(latestBeat.time) : null,
          responseTime: latestBeat?.ping ?? null,
          tags: monitor.tags?.map((t) => t.name) || [],
        });
      }
    }

    return monitors;
  }

  private mapHeartbeatStatus(status: number): MonitorStatus {
    switch (status) {
      case 0:
        return MonitorStatus.DOWN;
      case 1:
        return MonitorStatus.UP;
      case 2:
        return MonitorStatus.PENDING;
      case 3:
        return MonitorStatus.MAINTENANCE;
      default:
        return MonitorStatus.UNKNOWN;
    }
  }

  private mapIncident(incident: UKIncident): Incident {
    const styleMap: Record<string, IncidentStyle> = {
      info: IncidentStyle.INFO,
      warning: IncidentStyle.WARNING,
      danger: IncidentStyle.DANGER,
      primary: IncidentStyle.PRIMARY,
    };

    return {
      id: String(incident.id),
      title: incident.title,
      content: incident.content,
      style: styleMap[incident.style] || IncidentStyle.INFO,
      createdAt: parseAsUtc(incident.createdDate),
      updatedAt: incident.lastUpdatedDate ? parseAsUtc(incident.lastUpdatedDate) : null,
    };
  }

  private mapMaintenance(maintenance: UKMaintenance): Maintenance {
    if (maintenance.strategy === 'manual') {
      return {
        id: String(maintenance.id),
        title: maintenance.title,
        description: maintenance.description,
        status: maintenance.status,
        startDate: null,
        endDate: null,
      };
    }

    let startDate: Date | null = null;
    let endDate: Date | null = null;

    if (maintenance.timeslotList?.length > 0) {
      const firstSlot = maintenance.timeslotList[0];
      const lastSlot = maintenance.timeslotList[maintenance.timeslotList.length - 1];

      if (firstSlot?.startDate) {
        startDate = parseAsUtc(firstSlot.startDate);
      }
      if (lastSlot?.endDate) {
        endDate = parseAsUtc(lastSlot.endDate);
      }
    }

    if (!startDate && maintenance.dateRange?.length === 2 && maintenance.dateRange[0]) {
      startDate = parseAsUtc(maintenance.dateRange[0]);
    }
    if (!endDate && maintenance.dateRange?.length === 2 && maintenance.dateRange[1]) {
      endDate = parseAsUtc(maintenance.dateRange[1]);
    }

    return {
      id: String(maintenance.id),
      title: maintenance.title,
      description: maintenance.description,
      status: maintenance.status,
      startDate,
      endDate,
    };
  }

  private calculateOverallStatus(
    counts: { up: number; down: number; maintenance: number; total: number },
    incidents: UKIncident[],
  ): OverallStatus {
    const hasDangerIncident = incidents.some((i) => i.style === 'danger');
    if (hasDangerIncident) return OverallStatus.MAJOR_OUTAGE;
    if (counts.down > counts.total / 2) return OverallStatus.MAJOR_OUTAGE;
    if (counts.down > 0) return OverallStatus.PARTIAL_OUTAGE;
    if (incidents.length > 0) return OverallStatus.DEGRADED;
    if (counts.maintenance > 0) return OverallStatus.MAINTENANCE;
    if (counts.up === counts.total && counts.total > 0) return OverallStatus.OPERATIONAL;
    return OverallStatus.UNKNOWN;
  }

  private getStatusText(status: OverallStatus): string {
    const texts: Record<OverallStatus, string> = {
      [OverallStatus.OPERATIONAL]: 'All Systems Operational',
      [OverallStatus.DEGRADED]: 'Degraded Performance',
      [OverallStatus.PARTIAL_OUTAGE]: 'Partial System Outage',
      [OverallStatus.MAJOR_OUTAGE]: 'Major System Outage',
      [OverallStatus.MAINTENANCE]: 'Scheduled Maintenance',
      [OverallStatus.UNKNOWN]: 'Status Unknown',
    };
    return texts[status];
  }
}
