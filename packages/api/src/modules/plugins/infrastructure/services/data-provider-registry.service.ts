import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

import { DataProviderType } from '../../constants/plugin.constants';
import type { BusySlot, RegisteredDataProvider } from '../interfaces/data-provider.interface';
import { PluginConfigService } from './plugin-config.service';
import { PluginDiscoveryService } from './plugin-discovery.service';
import { PluginContextFactory } from './plugin-context.factory';
import { PluginLifecycleService } from './plugin-lifecycle.service';

@Injectable()
export class DataProviderRegistryService implements OnModuleInit {
  private readonly logger = new Logger(DataProviderRegistryService.name);
  private readonly providers = new Map<DataProviderType, RegisteredDataProvider[]>();

  constructor(
    private readonly pluginConfigService: PluginConfigService,
    private readonly pluginDiscoveryService: PluginDiscoveryService,
    private readonly pluginContextFactory: PluginContextFactory,
    private readonly lifecycleService: PluginLifecycleService,
  ) {}

  onModuleInit(): void {
    const { dataProviders } = this.pluginDiscoveryService.getComponents();

    for (const [dataType, dpList] of dataProviders) {
      this.providers.set(
        dataType as DataProviderType,
        dpList.map((p) => ({
          metadata: p.metadata,
          instance: p.instance,
        })),
      );

      for (const p of dpList) {
        this.logger.log(
          `Discovered data provider: ${p.metadata.pluginId} for type: ${p.metadata.dataType}`,
        );
      }
    }

    this.logger.log(
      `Data provider discovery complete. Found providers for ${this.providers.size} type(s).`,
    );
  }

  async getExternalBusySlots(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<BusySlot[]> {
    const availabilityProviders = this.providers.get(DataProviderType.CALENDAR_AVAILABILITY) || [];

    if (availabilityProviders.length === 0) {
      return [];
    }

    const results: BusySlot[] = [];

    for (const provider of availabilityProviders) {
      if (!this.lifecycleService.isReady(provider.metadata.pluginId)) {
        this.logger.warn(
          `Skipping data provider for ${provider.metadata.pluginId}: plugin not ready`,
        );
        continue;
      }

      const config = await this.pluginConfigService.getEffectiveConfig(
        provider.metadata.pluginId,
        organizationId,
        calendarId,
      );

      if (!config) {
        this.logger.debug(
          `Provider ${provider.metadata.pluginId} not enabled for org=${organizationId}, calendar=${calendarId}`,
        );
        continue;
      }

      const context = this.pluginContextFactory.create({
        pluginId: provider.metadata.pluginId,
        organizationId,
        calendarId,
        config: config.config,
      });

      try {
        this.logger.debug(
          `Fetching busy slots from ${provider.metadata.pluginId} for ${start.toISOString()} to ${end.toISOString()}`,
        );
        const busySlots = await provider.instance.getBusySlots(context, start, end);
        results.push(...busySlots);
        this.logger.debug(
          `Provider ${provider.metadata.pluginId} returned ${busySlots.length} busy slot(s)`,
        );
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Provider ${provider.metadata.pluginId} failed: ${errorMessage}`, error);
      }
    }

    return results;
  }

  getProviders(type: DataProviderType): RegisteredDataProvider[] {
    return this.providers.get(type) || [];
  }
}
