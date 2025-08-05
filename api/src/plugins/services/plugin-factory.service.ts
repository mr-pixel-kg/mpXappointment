import { Injectable, Logger } from '@nestjs/common';
import { Plugin, PluginConfiguration } from '../interfaces/plugin.interface';
import { KerioExchangePlugin } from '../implementations/kerio-exchange/kerio-exchange.plugin';
import { PluginRegistry } from './plugin-registry.service';

@Injectable()
export class PluginFactoryService {
  private readonly logger = new Logger(PluginFactoryService.name);

  constructor(private readonly pluginRegistry: PluginRegistry) {
    this.registerBuiltInPlugins();
  }

  private registerBuiltInPlugins(): void {
    this.pluginRegistry.register('kerio-exchange', KerioExchangePlugin);
  }

  async createPlugin(
    pluginName: string,
    config: PluginConfiguration,
  ): Promise<Plugin> {
    const PluginClass = this.pluginRegistry.get(pluginName);
    if (!PluginClass) {
      throw new Error(`Plugin '${pluginName}' not found`);
    }

    const plugin = new PluginClass();
    const validationResult = await plugin.validateConfiguration(config);
    if (!validationResult.isValid) {
      throw new Error(
        `Configuration validation failed: ${validationResult.errors.join(', ')}`,
      );
    }

    await plugin.initialize(config);
    return plugin;
  }

  async testPluginConnection(
    pluginName: string,
    config: PluginConfiguration,
  ): Promise<boolean> {
    try {
      const plugin = await this.createPlugin(pluginName, config);
      const result = await plugin.testConnection();
      await plugin.teardown();
      return result;
    } catch {
      return false;
    }
  }

  getAvailablePlugins(): string[] {
    return this.pluginRegistry.getRegisteredPlugins();
  }

  getPlugin(pluginName: string): Plugin | null {
    const PluginClass = this.pluginRegistry.get(pluginName);
    return PluginClass ? new PluginClass() : null;
  }

  getPluginInfo(
    pluginName: string,
  ): { name: string; version: string; supportedFeatures: string[] } | null {
    const PluginClass = this.pluginRegistry.get(pluginName);
    if (!PluginClass) return null;

    const plugin = new PluginClass();
    return {
      name: plugin.name,
      version: plugin.version,
      supportedFeatures: plugin.supportedFeatures.map((f) => f.toString()),
    };
  }
}
