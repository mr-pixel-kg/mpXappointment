import type { HealthProviderMetadata } from '../decorators/health-provider.decorator';

export interface PluginHealthStatus {
  healthy: boolean;
  message?: string;
  details?: Record<string, unknown>;
}

export interface IPluginHealthProvider {
  checkHealth(): Promise<PluginHealthStatus>;
}

export interface RegisteredHealthProvider {
  metadata: HealthProviderMetadata;
  instance: IPluginHealthProvider;
}
