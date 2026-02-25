import { Injectable, Logger, OnModuleInit, Type } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';

import { DataProviderType, PluginCapability, PluginIdEnum } from '../../constants/plugin.constants';
import { PLUGIN_METADATA_KEY } from '../decorators/plugin.decorator';
import {
  EVENT_HANDLER_METADATA_KEY,
  type EventHandlerMetadata,
} from '../decorators/event-handler.decorator';
import {
  DATA_PROVIDER_METADATA_KEY,
  type DataProviderMetadata,
} from '../decorators/data-provider.decorator';
import {
  HEALTH_PROVIDER_METADATA_KEY,
  type HealthProviderMetadata,
} from '../decorators/health-provider.decorator';
import type { IPlugin } from '../interfaces/plugin.interface';
import type { IPluginEventHandler } from '../interfaces/event-handler.interface';
import type { ICalendarAvailabilityProvider } from '../interfaces/data-provider.interface';
import type { IPluginHealthProvider } from '../interfaces/health-provider.interface';
import type { PluginEventType } from '../../constants/plugin.constants';

export interface DiscoveredPlugin {
  pluginId: PluginIdEnum;
  metatype: Type;
  instance: IPlugin;
}

export interface DiscoveredEventHandler {
  metadata: EventHandlerMetadata;
  metatype: Type;
  instance: IPluginEventHandler;
}

export interface DiscoveredDataProvider {
  metadata: DataProviderMetadata;
  metatype: Type;
  instance: ICalendarAvailabilityProvider;
}

export interface DiscoveredHealthProvider {
  metadata: HealthProviderMetadata;
  metatype: Type;
  instance: IPluginHealthProvider;
}

export interface DiscoveredPluginComponents {
  plugins: Map<string, DiscoveredPlugin>;
  eventHandlers: Map<string, DiscoveredEventHandler[]>;
  dataProviders: Map<string, DiscoveredDataProvider[]>;
  healthProviders: Map<string, DiscoveredHealthProvider>;
  inferredCapabilities: Map<string, PluginCapability[]>;
  inferredHandledEvents: Map<string, PluginEventType[]>;
  inferredProvidedData: Map<string, DataProviderType[]>;
}

@Injectable()
export class PluginDiscoveryService implements OnModuleInit {
  private readonly logger = new Logger(PluginDiscoveryService.name);
  private components!: DiscoveredPluginComponents;

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly reflector: Reflector,
  ) {}

  onModuleInit(): void {
    this.components = this.discoverAll();
    this.validate();
  }

  getComponents(): DiscoveredPluginComponents {
    return this.components;
  }

  private discoverAll(): DiscoveredPluginComponents {
    const plugins = new Map<string, DiscoveredPlugin>();
    const eventHandlers = new Map<string, DiscoveredEventHandler[]>();
    const dataProviders = new Map<string, DiscoveredDataProvider[]>();
    const healthProviders = new Map<string, DiscoveredHealthProvider>();

    const providers = this.discoveryService.getProviders();

    for (const wrapper of providers) {
      const metatype = wrapper.metatype as Type | undefined;
      const instance: unknown = wrapper.instance;
      if (!metatype || !instance) continue;

      const pluginId = this.reflector.get<PluginIdEnum>(PLUGIN_METADATA_KEY, metatype);
      if (pluginId) {
        if (plugins.has(pluginId)) {
          throw new Error(`Duplicate plugin registration: ${pluginId}`);
        }
        plugins.set(pluginId, { pluginId, metatype, instance: instance as IPlugin });
      }

      const ehMeta = this.reflector.get<EventHandlerMetadata>(EVENT_HANDLER_METADATA_KEY, metatype);
      if (ehMeta) {
        const existing = eventHandlers.get(ehMeta.pluginId) || [];
        existing.push({
          metadata: ehMeta,
          metatype,
          instance: instance as IPluginEventHandler,
        });
        eventHandlers.set(ehMeta.pluginId, existing);
      }

      const dpMeta = this.reflector.get<DataProviderMetadata>(DATA_PROVIDER_METADATA_KEY, metatype);
      if (dpMeta) {
        const key = dpMeta.dataType;
        const existing = dataProviders.get(key) || [];
        existing.push({
          metadata: dpMeta,
          metatype,
          instance: instance as ICalendarAvailabilityProvider,
        });
        dataProviders.set(key, existing);
      }

      const hpMeta = this.reflector.get<HealthProviderMetadata>(
        HEALTH_PROVIDER_METADATA_KEY,
        metatype,
      );
      if (hpMeta) {
        healthProviders.set(hpMeta.pluginId, {
          metadata: hpMeta,
          metatype,
          instance: instance as IPluginHealthProvider,
        });
      }
    }

    const inferredCapabilities = new Map<string, PluginCapability[]>();
    const inferredHandledEvents = new Map<string, PluginEventType[]>();
    const inferredProvidedData = new Map<string, DataProviderType[]>();

    for (const pluginId of plugins.keys()) {
      const caps: PluginCapability[] = [];
      const pluginDataTypes: DataProviderType[] = [];

      if (eventHandlers.has(pluginId)) {
        caps.push(PluginCapability.EVENT_HANDLER);
      }

      if (healthProviders.has(pluginId)) {
        caps.push(PluginCapability.HEALTH_PROVIDER);
      }

      for (const [dataType, dpList] of dataProviders) {
        if (dpList.some((p) => String(p.metadata.pluginId) === pluginId)) {
          if (!caps.includes(PluginCapability.DATA_PROVIDER)) {
            caps.push(PluginCapability.DATA_PROVIDER);
          }
          pluginDataTypes.push(dataType as DataProviderType);
        }
      }

      inferredCapabilities.set(pluginId, caps);
      inferredProvidedData.set(pluginId, pluginDataTypes);

      const allEvents = (eventHandlers.get(pluginId) || []).flatMap((h) => h.metadata.events);
      inferredHandledEvents.set(pluginId, [...new Set(allEvents)]);
    }

    return {
      plugins,
      eventHandlers,
      dataProviders,
      healthProviders,
      inferredCapabilities,
      inferredHandledEvents,
      inferredProvidedData,
    };
  }

  private validate(): void {
    const { plugins, eventHandlers, dataProviders, healthProviders } = this.components;

    for (const [pluginId] of eventHandlers) {
      if (!plugins.has(pluginId)) {
        throw new Error(`PluginEventHandler references unregistered plugin: ${pluginId}`);
      }
    }

    for (const [pluginId] of healthProviders) {
      if (!plugins.has(pluginId)) {
        throw new Error(`PluginHealthProvider references unregistered plugin: ${pluginId}`);
      }
    }

    for (const [, dpList] of dataProviders) {
      for (const p of dpList) {
        if (!plugins.has(p.metadata.pluginId)) {
          throw new Error(
            `PluginDataProvider references unregistered plugin: ${p.metadata.pluginId}`,
          );
        }
      }
    }

    this.logger.log(`Plugin discovery complete: ${plugins.size} plugin(s), validated.`);
  }
}
