export class PluginMetrics {
  pluginName: string;
  organizationId: string;
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  averageResponseTime: number;
  lastSyncAt?: Date;
  errorRate: number;
  uptime: number;
  operationsCount: OperationMetrics;
  customMetrics?: Record<string, any>;
}

export class OperationMetrics {
  create: number;
  update: number;
  delete: number;
  fetch: number;
  availability: number;
}
