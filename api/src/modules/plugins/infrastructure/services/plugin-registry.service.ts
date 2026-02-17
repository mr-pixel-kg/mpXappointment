import { existsSync, readFileSync, readdirSync } from 'fs';
import { basename, extname, join } from 'path';
import { Injectable, Logger, OnModuleInit, Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DiscoveryService, Reflector } from '@nestjs/core';

import { PLUGIN_METADATA_KEY } from '../decorators/plugin.decorator';
import type { IPlugin, PluginManifest, RegisteredPlugin } from '../interfaces/plugin.interface';
import { PluginIdEnum } from '../../constants/plugin.constants';
import type { AppConfig } from '../../../../config/app.config';

@Injectable()
export class PluginRegistryService implements OnModuleInit {
  private readonly logger = new Logger(PluginRegistryService.name);
  private readonly plugins = new Map<string, RegisteredPlugin>();
  private readonly apiBaseUrl: string;

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
  ) {
    this.apiBaseUrl =
      this.configService.get<AppConfig>('app')?.API_BASE_URL?.replace(/\/+$/, '') ?? '';
  }

  async onModuleInit(): Promise<void> {
    await this.discoverPlugins();
  }

  private async discoverPlugins(): Promise<void> {
    const providers = this.discoveryService.getProviders();

    for (const wrapper of providers) {
      const metatype = wrapper.metatype as Type<IPlugin> | undefined;
      const instance = wrapper.instance as IPlugin | undefined;
      if (!metatype || !instance) continue;

      const manifest = this.reflector.get<PluginManifest>(PLUGIN_METADATA_KEY, metatype);
      if (!manifest) continue;

      const iconPath = this.discoverIcon(manifest.id);
      const translations = this.discoverTranslations(manifest.id);
      const hasI18n = Object.keys(translations).length > 0;

      this.plugins.set(manifest.id, { manifest, instance, iconPath, translations });
      this.logger.log(
        `Discovered plugin: ${manifest.name} (${manifest.id}) v${manifest.version}${iconPath ? ' [icon]' : ''}${hasI18n ? ' [i18n]' : ''}`,
      );

      if (instance.onLoad) {
        try {
          await instance.onLoad();
          this.logger.debug(`Plugin ${manifest.id} loaded successfully`);
        } catch (error) {
          this.logger.error(`Plugin ${manifest.id} failed to load`, error);
        }
      }
    }

    this.logger.log(`Plugin discovery complete. Found ${this.plugins.size} plugin(s).`);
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

  private discoverIcon(pluginId: string): string | undefined {
    const integrationDir = this.getIntegrationDir(pluginId);
    const svgPath = join(integrationDir, 'icon.svg');
    if (existsSync(svgPath)) return svgPath;
    const pngPath = join(integrationDir, 'icon.png');
    if (existsSync(pngPath)) return pngPath;
    return undefined;
  }

  private discoverTranslations(pluginId: string): Record<string, Record<string, unknown>> {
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

  getPlugin(pluginId: PluginIdEnum): RegisteredPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  getManifest(
    pluginId: PluginIdEnum,
    lang?: string,
  ): (PluginManifest & { iconUrl?: string }) | undefined {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) return undefined;

    const iconUrl = plugin.iconPath
      ? `${this.apiBaseUrl}/plugins/${plugin.manifest.id}/icon`
      : undefined;

    const manifest =
      lang && plugin.instance.createManifest
        ? plugin.instance.createManifest(lang)
        : plugin.manifest;

    return { ...manifest, iconUrl };
  }

  getIconPath(pluginId: PluginIdEnum): string | undefined {
    return this.plugins.get(pluginId)?.iconPath;
  }

  hasPlugin(pluginId: PluginIdEnum): boolean {
    return this.plugins.has(pluginId);
  }

  getAllManifests(): PluginManifest[] {
    return Array.from(this.plugins.values()).map((p) => p.manifest);
  }
}
