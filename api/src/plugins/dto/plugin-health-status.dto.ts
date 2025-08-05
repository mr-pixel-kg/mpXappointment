export class PluginHealthStatus {
  isHealthy: boolean;
  status: 'healthy' | 'degraded' | 'unhealthy';
  lastCheckedAt: Date;
  details?: HealthDetail[];
  uptime?: number;
  responseTime?: number;
  errorRate?: number;
  metrics?: {
    totalSyncs: number;
    successfulSyncs: number;
    failedSyncs: number;
    averageResponseTime: number;
    lastSyncAt?: Date;
  };
}

export class HealthDetail {
  component: string;
  status: 'ok' | 'warning' | 'error';
  message?: string;
  lastError?: string;
  lastErrorAt?: Date;
  responseTime?: number;
}
