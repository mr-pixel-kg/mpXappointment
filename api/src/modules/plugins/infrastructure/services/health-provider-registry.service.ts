import { Injectable, Logger, OnModuleInit, Type } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';

import {
  HEALTH_PROVIDER_METADATA_KEY,
  type HealthProviderMetadata,
} from '../decorators/health-provider.decorator';
import type {
  IPluginHealthProvider,
  PluginHealthStatus,
  RegisteredHealthProvider,
} from '../interfaces/health-provider.interface';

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
    private readonly discoveryService: DiscoveryService,
    private readonly reflector: Reflector,
  ) {}

  onModuleInit(): void {
    this.discoverProviders();
  }

  private discoverProviders(): void {
    const providers = this.discoveryService.getProviders();

    for (const wrapper of providers) {
      const metatype = wrapper.metatype as Type<IPluginHealthProvider> | undefined;
      const instance = wrapper.instance as IPluginHealthProvider | undefined;
      if (!metatype || !instance) continue;

      const metadata = this.reflector.get<HealthProviderMetadata>(
        HEALTH_PROVIDER_METADATA_KEY,
        metatype,
      );
      if (!metadata) continue;

      if (typeof instance.checkHealth !== 'function') {
        this.logger.warn(`Health provider ${metadata.name} does not implement checkHealth method`);
        continue;
      }

      this.providers.set(metadata.pluginId, { metadata, instance });
      this.logger.log(`Discovered health provider: ${metadata.name} (${metadata.pluginId})`);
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
