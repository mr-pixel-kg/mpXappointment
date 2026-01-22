import { Injectable, Logger, OnModuleInit, Type } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';

import { PLUGIN_METADATA_KEY } from '../decorators/plugin.decorator';
import type { IPlugin, PluginManifest, RegisteredPlugin } from '../interfaces/plugin.interface';
import { PluginIdEnum } from '../../constants/plugin.constants';

@Injectable()
export class PluginRegistryService implements OnModuleInit {
  private readonly logger = new Logger(PluginRegistryService.name);
  private readonly plugins = new Map<string, RegisteredPlugin>();

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly reflector: Reflector,
  ) {}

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

      this.plugins.set(manifest.id, { manifest, instance });
      this.logger.log(`Discovered plugin: ${manifest.name} (${manifest.id}) v${manifest.version}`);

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

  getAllPlugins(): RegisteredPlugin[] {
    return Array.from(this.plugins.values());
  }

  getPlugin(pluginId: PluginIdEnum): RegisteredPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  getManifest(pluginId: PluginIdEnum): PluginManifest | undefined {
    return this.plugins.get(pluginId)?.manifest;
  }

  hasPlugin(pluginId: PluginIdEnum): boolean {
    return this.plugins.has(pluginId);
  }

  getAllManifests(): PluginManifest[] {
    return Array.from(this.plugins.values()).map((p) => p.manifest);
  }
}
