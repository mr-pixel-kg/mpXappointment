import type { PluginIdEnum } from '../../constants/plugin.constants';

export interface PluginHealthStatus {
  healthy: boolean;
  message?: string;
  details?: Record<string, unknown>;
}

export interface IPluginHealthProvider {
  checkHealth(): Promise<PluginHealthStatus>;
}

export interface HealthCheckResult {
  pluginId: PluginIdEnum;
  name: string;
  status: PluginHealthStatus;
}
