export interface PluginHealthStatus {
  healthy: boolean;
  message?: string;
  details?: Record<string, unknown>;
}

export interface IPluginHealthProvider {
  checkHealth(): Promise<PluginHealthStatus>;
}
