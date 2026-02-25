import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

import type {
  PluginHealthStatus,
  RegisteredHealthProvider,
} from '../interfaces/health-provider.interface';
import { PluginDiscoveryService } from './plugin-discovery.service';
import { PluginLifecycleService } from './plugin-lifecycle.service';

const DEFAULT_TIMEOUT = 5000;

export interface HealthCheckResult {
  pluginId: string;
  name: string;
  status: PluginHealthStatus;
}

@Injectable()
export class HealthProviderRegistryService implements OnModuleInit {
  private readonly logger = new Logger(HealthProviderRegistryService.name);
  private readonly providers = new Map<string, RegisteredHealthProvider>();

  constructor(
    private readonly pluginDiscoveryService: PluginDiscoveryService,
    private readonly lifecycleService: PluginLifecycleService,
  ) {}

  onModuleInit(): void {
    const { healthProviders } = this.pluginDiscoveryService.getComponents();

    for (const [pluginId, hp] of healthProviders) {
      if (typeof hp.instance.checkHealth !== 'function') {
        this.logger.warn(
          `Health provider ${hp.metadata.name} does not implement checkHealth method`,
        );
        continue;
      }

      this.providers.set(pluginId, { metadata: hp.metadata, instance: hp.instance });
      this.logger.log(`Discovered health provider: ${hp.metadata.name} (${pluginId})`);
    }

    this.logger.log(
      `Health provider discovery complete. Found ${this.providers.size} provider(s).`,
    );
  }

  getAllProviders(): RegisteredHealthProvider[] {
    return Array.from(this.providers.values());
  }

  getProvider(pluginId: string): RegisteredHealthProvider | undefined {
    return this.providers.get(pluginId);
  }

  hasProviders(): boolean {
    return this.providers.size > 0;
  }

  async checkProvider(provider: RegisteredHealthProvider): Promise<HealthCheckResult> {
    if (!this.lifecycleService.isReady(provider.metadata.pluginId)) {
      return {
        pluginId: provider.metadata.pluginId,
        name: provider.metadata.name,
        status: {
          healthy: false,
          message: `Plugin not ready (state: ${this.lifecycleService.getState(provider.metadata.pluginId)})`,
        },
      };
    }

    const timeout = provider.metadata.timeout || DEFAULT_TIMEOUT;

    try {
      const status = await Promise.race([
        provider.instance.checkHealth(),
        new Promise<PluginHealthStatus>((_, reject) =>
          setTimeout(() => reject(new Error('Health check timed out')), timeout),
        ),
      ]);

      return {
        pluginId: provider.metadata.pluginId,
        name: provider.metadata.name,
        status,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Health check failed for ${provider.metadata.name}: ${message}`);
      return {
        pluginId: provider.metadata.pluginId,
        name: provider.metadata.name,
        status: {
          healthy: false,
          message,
        },
      };
    }
  }

  async checkAllProviders(): Promise<HealthCheckResult[]> {
    const providers = this.getAllProviders();
    return Promise.all(providers.map((p) => this.checkProvider(p)));
  }
}
