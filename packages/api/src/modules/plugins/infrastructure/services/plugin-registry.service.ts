import { existsSync, readFileSync, readdirSync } from 'fs';
import { basename, extname, join } from 'path';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { PluginManifest, RegisteredPlugin } from '../interfaces/plugin.interface';
import { PluginIdEnum } from '../../constants/plugin.constants';
import type { AppConfig } from '../../../../config/app.config';
import { PluginDiscoveryService } from './plugin-discovery.service';

@Injectable()
export class PluginRegistryService implements OnModuleInit {
  private readonly logger = new Logger(PluginRegistryService.name);
  private readonly plugins = new Map<string, RegisteredPlugin>();
  private readonly manifestCache = new Map<string, PluginManifest & { iconUrl?: string }>();
  private readonly apiBaseUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly pluginDiscoveryService: PluginDiscoveryService,
  ) {
    this.apiBaseUrl =
      this.configService.get<AppConfig>('app')?.API_BASE_URL?.replace(/\/+$/, '') ?? '';
  }

  onModuleInit(): void {
    const { plugins } = this.pluginDiscoveryService.getComponents();

    for (const [pluginId, discovered] of plugins) {
      const manifest = discovered.instance.createManifest();
      const iconPath = this.findIconPath(pluginId);
      const translations = this.loadTranslations(pluginId);
      const hasI18n = Object.keys(translations).length > 0;

      this.plugins.set(pluginId, {
        manifest,
        instance: discovered.instance,
        iconPath,
        translations,
      });
      this.logger.log(
        `Registered plugin: ${manifest.name} (${pluginId}) v${manifest.version}${iconPath ? ' [icon]' : ''}${hasI18n ? ' [i18n]' : ''}`,
      );
    }
  }

  private getIntegrationDir(pluginId: string): string {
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

  private findIconPath(pluginId: string): string | undefined {
    const integrationDir = this.getIntegrationDir(pluginId);
    const svgPath = join(integrationDir, 'icon.svg');
    if (existsSync(svgPath)) return svgPath;
    const pngPath = join(integrationDir, 'icon.png');
    if (existsSync(pngPath)) return pngPath;
    return undefined;
  }

  private loadTranslations(pluginId: string): Record<string, Record<string, unknown>> {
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

  getAllPlugins(): RegisteredPlugin[] {
    return Array.from(this.plugins.values());
  }

  getPlugin(pluginId: PluginIdEnum | string): RegisteredPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  getManifest(
    pluginId: PluginIdEnum | string,
    lang?: string,
  ): (PluginManifest & { iconUrl?: string }) | undefined {
    const cacheKey = `${pluginId}:${lang || 'default'}`;
    const cached = this.manifestCache.get(cacheKey);
    if (cached) return cached;

    const plugin = this.plugins.get(pluginId);
    if (!plugin) return undefined;

    const iconUrl = plugin.iconPath
      ? `${this.apiBaseUrl}/plugins/${plugin.manifest.id}/icon`
      : undefined;

    const manifest = lang ? plugin.instance.createManifest(lang) : plugin.manifest;

    const inferred = this.pluginDiscoveryService.getComponents();
    const result = {
      ...manifest,
      capabilities: manifest.capabilities ?? inferred.inferredCapabilities.get(pluginId) ?? [],
      handledEvents: manifest.handledEvents ?? inferred.inferredHandledEvents.get(pluginId) ?? [],
      providedData: manifest.providedData ?? inferred.inferredProvidedData.get(pluginId) ?? [],
      iconUrl,
    };

    this.manifestCache.set(cacheKey, result);
    return result;
  }

  getIconPath(pluginId: PluginIdEnum | string): string | undefined {
    return this.plugins.get(pluginId)?.iconPath;
  }

  hasPlugin(pluginId: PluginIdEnum | string): boolean {
    return this.plugins.has(pluginId);
  }

  getAllManifests(): PluginManifest[] {
    return Array.from(this.plugins.values()).map((p) => {
      const inferred = this.pluginDiscoveryService.getComponents();
      return {
        ...p.manifest,
        capabilities:
          p.manifest.capabilities ?? inferred.inferredCapabilities.get(p.manifest.id) ?? [],
        handledEvents:
          p.manifest.handledEvents ?? inferred.inferredHandledEvents.get(p.manifest.id) ?? [],
        providedData:
          p.manifest.providedData ?? inferred.inferredProvidedData.get(p.manifest.id) ?? [],
      };
    });
  }
}
