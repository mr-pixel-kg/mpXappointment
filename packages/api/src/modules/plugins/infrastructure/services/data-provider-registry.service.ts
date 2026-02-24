import { Injectable, Logger, OnModuleInit, Type } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';

import { DataProviderType } from '../../constants/plugin.constants';
import {
  DATA_PROVIDER_METADATA_KEY,
  type DataProviderMetadata,
} from '../decorators/data-provider.decorator';
import type {
  BusySlot,
  ICalendarAvailabilityProvider,
  ProviderContext,
  RegisteredDataProvider,
} from '../interfaces/data-provider.interface';
import { PluginConfigService } from './plugin-config.service';

@Injectable()
export class DataProviderRegistryService implements OnModuleInit {
  private readonly logger = new Logger(DataProviderRegistryService.name);
  private readonly providers = new Map<DataProviderType, RegisteredDataProvider[]>();

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly reflector: Reflector,
    private readonly pluginConfigService: PluginConfigService,
  ) {}

  onModuleInit(): void {
    this.discoverProviders();
  }

  private discoverProviders(): void {
    const providers = this.discoveryService.getProviders();

    for (const wrapper of providers) {
      const metatype = wrapper.metatype as Type<ICalendarAvailabilityProvider> | undefined;
      const instance = wrapper.instance as ICalendarAvailabilityProvider | undefined;
      if (!metatype || !instance) continue;

      const metadata = this.reflector.get<DataProviderMetadata>(
        DATA_PROVIDER_METADATA_KEY,
        metatype,
      );
      if (!metadata) continue;

      this.logger.log(
        `Discovered data provider: ${metadata.pluginId} for type: ${metadata.dataType}`,
      );

      const existing = this.providers.get(metadata.dataType) || [];
      existing.push({ metadata, instance });
      this.providers.set(metadata.dataType, existing);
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

      const context: ProviderContext = {
        organizationId,
        calendarId,
        config: config.config,
      };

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
