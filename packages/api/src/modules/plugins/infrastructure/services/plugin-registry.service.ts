import { existsSync, readFileSync, readdirSync } from 'fs';
import { basename, extname, join } from 'path';
import { Injectable, Logger, OnModuleInit, Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DiscoveryService, Reflector } from '@nestjs/core';

import type { AppConfig } from '../../../../config/app.config';
import {
  DataProviderType,
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginStatus,
} from '../../constants/plugin.constants';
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
import type { IPlugin, PluginManifest } from '../interfaces/plugin.interface';
import type { IPluginEventHandler } from '../interfaces/event-handler.interface';
import type { ICalendarAvailabilityProvider } from '../interfaces/data-provider.interface';
import type { IPluginHealthProvider } from '../interfaces/health-provider.interface';
import { PluginI18nService } from './plugin-i18n.service';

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

export interface PluginRegistration {
  pluginId: PluginIdEnum;
  manifest: PluginManifest;
  instance: IPlugin;
  iconPath?: string;
  translations: Record<string, Record<string, unknown>>;
  eventHandlers: DiscoveredEventHandler[];
  dataProviders: DiscoveredDataProvider[];
  healthProviders: DiscoveredHealthProvider[];
  status: PluginStatus;
}

@Injectable()
export class PluginRegistryService implements OnModuleInit {
  private readonly logger = new Logger(PluginRegistryService.name);
  private readonly plugins = new Map<string, PluginRegistration>();
  private readonly manifestCache = new Map<string, PluginManifest & { iconUrl?: string }>();
  private readonly apiBaseUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly discoveryService: DiscoveryService,
    private readonly reflector: Reflector,
    private readonly pluginI18nService: PluginI18nService,
  ) {
    this.apiBaseUrl =
      this.configService.get<AppConfig>('app')?.API_BASE_URL?.replace(/\/+$/, '') ?? '';
  }

  onModuleInit(): void {
    this.discover();
    this.validate();
  }

  getPlugin(pluginId: PluginIdEnum): PluginRegistration | undefined {
    return this.plugins.get(pluginId);
  }

  getAllPlugins(): PluginRegistration[] {
    return Array.from(this.plugins.values());
  }

  hasPlugin(pluginId: PluginIdEnum): boolean {
    return this.plugins.has(pluginId);
  }

  isReady(pluginId: PluginIdEnum): boolean {
    return this.plugins.get(pluginId)?.status === PluginStatus.READY;
  }

  getStatus(pluginId: PluginIdEnum): PluginStatus | undefined {
    return this.plugins.get(pluginId)?.status;
  }

  getIconPath(pluginId: PluginIdEnum): string | undefined {
    return this.plugins.get(pluginId)?.iconPath;
  }

  getManifest(
    pluginId: PluginIdEnum,
    lang?: string,
  ): (PluginManifest & { iconUrl?: string }) | undefined {
    const cacheKey = `${pluginId}:${lang || 'default'}`;
    const cached = this.manifestCache.get(cacheKey);
    if (cached) return cached;

    const reg = this.plugins.get(pluginId);
    if (!reg) return undefined;

    const iconUrl = reg.iconPath ? `${this.apiBaseUrl}/plugins/${reg.manifest.id}/icon` : undefined;

    const manifest = lang ? reg.instance.createManifest(lang) : reg.manifest;

    const result = {
      ...manifest,
      capabilities: manifest.capabilities ?? this.inferCapabilities(reg),
      handledEvents: manifest.handledEvents ?? this.inferHandledEvents(reg),
      providedData: manifest.providedData ?? this.inferProvidedData(reg),
      iconUrl,
    };

    this.manifestCache.set(cacheKey, result);
    return result;
  }

  getAllManifests(): PluginManifest[] {
    return Array.from(this.plugins.values()).map((reg) => ({
      ...reg.manifest,
      capabilities: reg.manifest.capabilities ?? this.inferCapabilities(reg),
      handledEvents: reg.manifest.handledEvents ?? this.inferHandledEvents(reg),
      providedData: reg.manifest.providedData ?? this.inferProvidedData(reg),
    }));
  }

  getEventHandlersForEvent(eventType: PluginEventType): DiscoveredEventHandler[] {
    const result: DiscoveredEventHandler[] = [];
    for (const reg of this.plugins.values()) {
      for (const handler of reg.eventHandlers) {
        if (handler.metadata.events.includes(eventType)) {
          result.push(handler);
        }
      }
    }
    return result;
  }

  getDataProviders(type: DataProviderType): DiscoveredDataProvider[] {
    const result: DiscoveredDataProvider[] = [];
    for (const reg of this.plugins.values()) {
      for (const provider of reg.dataProviders) {
        if (provider.metadata.dataType === type) {
          result.push(provider);
        }
      }
    }
    return result;
  }

  getHealthProviders(): Array<{ pluginId: PluginIdEnum; provider: DiscoveredHealthProvider }> {
    const result: Array<{ pluginId: PluginIdEnum; provider: DiscoveredHealthProvider }> = [];
    for (const reg of this.plugins.values()) {
      for (const provider of reg.healthProviders) {
        if (typeof provider.instance.checkHealth === 'function') {
          result.push({ pluginId: reg.pluginId, provider });
        }
      }
    }
    return result;
  }

  private discover(): void {
    const pluginMap = new Map<string, { metatype: Type; instance: IPlugin }>();
    const eventHandlerMap = new Map<string, DiscoveredEventHandler[]>();
    const dataProviderMap = new Map<string, DiscoveredDataProvider[]>();
    const healthProviderMap = new Map<string, DiscoveredHealthProvider[]>();

    const providers = this.discoveryService.getProviders();

    for (const wrapper of providers) {
      const metatype = wrapper.metatype as Type | undefined;
      const instance: unknown = wrapper.instance;
      if (!metatype || !instance) continue;

      const pluginId = this.reflector.get<PluginIdEnum>(PLUGIN_METADATA_KEY, metatype);
      if (pluginId) {
        if (pluginMap.has(pluginId)) {
          throw new Error(`Duplicate plugin registration: ${pluginId}`);
        }
        pluginMap.set(pluginId, { metatype, instance: instance as IPlugin });
      }

      const ehMeta = this.reflector.get<EventHandlerMetadata>(EVENT_HANDLER_METADATA_KEY, metatype);
      if (ehMeta) {
        const existing = eventHandlerMap.get(ehMeta.pluginId) || [];
        existing.push({ metadata: ehMeta, metatype, instance: instance as IPluginEventHandler });
        eventHandlerMap.set(ehMeta.pluginId, existing);
      }

      const dpMeta = this.reflector.get<DataProviderMetadata>(DATA_PROVIDER_METADATA_KEY, metatype);
      if (dpMeta) {
        const existing = dataProviderMap.get(dpMeta.pluginId) || [];
        existing.push({
          metadata: dpMeta,
          metatype,
          instance: instance as ICalendarAvailabilityProvider,
        });
        dataProviderMap.set(dpMeta.pluginId, existing);
      }

      const hpMeta = this.reflector.get<HealthProviderMetadata>(
        HEALTH_PROVIDER_METADATA_KEY,
        metatype,
      );
      if (hpMeta) {
        const existing = healthProviderMap.get(hpMeta.pluginId) || [];
        existing.push({
          metadata: hpMeta,
          metatype,
          instance: instance as IPluginHealthProvider,
        });
        healthProviderMap.set(hpMeta.pluginId, existing);
      }
    }

    for (const [pluginIdStr, { instance }] of pluginMap) {
      const pluginId = pluginIdStr as PluginIdEnum;
      const manifest = instance.createManifest();
      const iconPath = this.findIconPath(pluginId);
      const translations = this.loadTranslations(pluginId);
      const hasI18n = Object.keys(translations).length > 0;

      this.pluginI18nService.registerTranslations(pluginId, translations);

      this.plugins.set(pluginId, {
        pluginId,
        manifest,
        instance,
        iconPath,
        translations,
        eventHandlers: eventHandlerMap.get(pluginId) || [],
        dataProviders: dataProviderMap.get(pluginId) || [],
        healthProviders: healthProviderMap.get(pluginId) || [],
        status: PluginStatus.LOADING,
      });

      this.logger.log(
        `Registered plugin: ${manifest.name} (${pluginId}) v${manifest.version}${iconPath ? ' [icon]' : ''}${hasI18n ? ' [i18n]' : ''}`,
      );
    }

    this._pendingEventHandlers = eventHandlerMap;
    this._pendingDataProviders = dataProviderMap;
    this._pendingHealthProviders = healthProviderMap;
  }

  private _pendingEventHandlers = new Map<string, DiscoveredEventHandler[]>();
  private _pendingDataProviders = new Map<string, DiscoveredDataProvider[]>();
  private _pendingHealthProviders = new Map<string, DiscoveredHealthProvider[]>();

  private validate(): void {
    for (const [pluginId] of this._pendingEventHandlers) {
      if (!this.plugins.has(pluginId)) {
        throw new Error(`PluginEventHandler references unregistered plugin: ${pluginId}`);
      }
    }

    for (const [pluginId] of this._pendingHealthProviders) {
      if (!this.plugins.has(pluginId)) {
        throw new Error(`PluginHealthProvider references unregistered plugin: ${pluginId}`);
      }
    }

    for (const [, dpList] of this._pendingDataProviders) {
      for (const p of dpList) {
        if (!this.plugins.has(p.metadata.pluginId)) {
          throw new Error(
            `PluginDataProvider references unregistered plugin: ${p.metadata.pluginId}`,
          );
        }
      }
    }

    this._pendingEventHandlers = new Map();
    this._pendingDataProviders = new Map();
    this._pendingHealthProviders = new Map();

    this.logger.log(`Plugin discovery complete: ${this.plugins.size} plugin(s), validated.`);
  }

  markReady(pluginId: PluginIdEnum): void {
    const reg = this.plugins.get(pluginId);
    if (reg) reg.status = PluginStatus.READY;
  }

  markError(pluginId: PluginIdEnum): void {
    const reg = this.plugins.get(pluginId);
    if (reg) reg.status = PluginStatus.ERROR;
  }

  private inferCapabilities(reg: PluginRegistration): PluginCapability[] {
    const caps: PluginCapability[] = [];
    if (reg.eventHandlers.length > 0) caps.push(PluginCapability.EVENT_HANDLER);
    if (reg.dataProviders.length > 0) caps.push(PluginCapability.DATA_PROVIDER);
    if (reg.healthProviders.length > 0) caps.push(PluginCapability.HEALTH_PROVIDER);
    return caps;
  }

  private inferHandledEvents(reg: PluginRegistration): PluginEventType[] {
    const events = reg.eventHandlers.flatMap((h) => h.metadata.events);
    return [...new Set(events)];
  }

  private inferProvidedData(reg: PluginRegistration): DataProviderType[] {
    const types = reg.dataProviders.map((p) => p.metadata.dataType);
    return [...new Set(types)];
  }

  private getIntegrationDir(pluginId: PluginIdEnum): string {
    const relativePath = join(__dirname, '..', '..', 'integrations', pluginId);
    if (existsSync(join(relativePath, 'i18n'))) return relativePath;

    return join(
      __dirname,
      '..',
      '..',
      '..',
      '..',
      '..',
      'modules',
      'plugins',
      'integrations',
      pluginId,
    );
  }

  private findIconPath(pluginId: PluginIdEnum): string | undefined {
    const integrationDir = this.getIntegrationDir(pluginId);
    const svgPath = join(integrationDir, 'icon.svg');
    if (existsSync(svgPath)) return svgPath;
    const pngPath = join(integrationDir, 'icon.png');
    if (existsSync(pngPath)) return pngPath;
    return undefined;
  }

  private loadTranslations(pluginId: PluginIdEnum): Record<string, Record<string, unknown>> {
    const i18nDir = join(this.getIntegrationDir(pluginId), 'i18n');
    if (!existsSync(i18nDir)) return {};

    const translations: Record<string, Record<string, unknown>> = {};

    try {
      const files = readdirSync(i18nDir).filter((f) => extname(f) === '.json');

      for (const file of files) {
        const lang = basename(file, '.json');
        const filePath = join(i18nDir, file);
        const content = readFileSync(filePath, 'utf-8');
        translations[lang] = JSON.parse(content) as Record<string, unknown>;
      }
    } catch (error) {
      this.logger.warn(`Failed to load translations for plugin ${pluginId}`, error);
    }

    return translations;
  }
}
