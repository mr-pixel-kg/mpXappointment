import { Injectable, Logger } from '@nestjs/common';
import { Plugin, PluginConfiguration } from '../interfaces/plugin.interface';
import { PluginRegistry } from './plugin-registry.service';
import { ConfigManager } from './config-manager.service';

@Injectable()
export class PluginFactory {
  private readonly logger = new Logger(PluginFactory.name);

  constructor(
    private readonly registry: PluginRegistry,
    private readonly configManager: ConfigManager,
  ) {}

  async createInstance(
    organizationId: string,
    pluginName: string,
    calendarId?: string,
  ): Promise<Plugin> {
    const config = await this.configManager.getPluginConfig(
      organizationId,
      pluginName,
      calendarId,
    );

    if (!config) {
      throw new Error(
        `No enabled configuration found for plugin '${pluginName}' in organization '${organizationId}'${calendarId ? ` and calendar '${calendarId}'` : ''}`,
      );
    }

    return this.createPluginInstance(pluginName, config);
  }

  async createPluginInstance(
    pluginName: string,
    config: PluginConfiguration,
  ): Promise<Plugin> {
    const PluginClass = this.registry.get(pluginName);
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

  async testConnection(
    organizationId: string,
    pluginName: string,
    calendarId?: string,
  ): Promise<boolean> {
    try {
      const plugin = await this.createInstance(
        organizationId,
        pluginName,
        calendarId,
      );
      const result = await plugin.testConnection();
      await plugin.teardown();
      return result;
    } catch {
      return false;
    }
  }

  getAvailablePlugins(): string[] {
    return this.registry.getRegisteredPlugins();
  }

  getPluginInfo(pluginName: string): {
    name: string;
    version: string;
    supportedFeatures: string[];
  } | null {
    const PluginClass = this.registry.get(pluginName);
    if (!PluginClass) return null;

    const plugin = new PluginClass();
    return {
      name: plugin.name,
      version: plugin.version,
      supportedFeatures: plugin.supportedFeatures.map((f) => f.toString()),
    };
  }

  getPlugin(pluginName: string): Plugin | null {
    const PluginClass = this.registry.get(pluginName);
    return PluginClass ? new PluginClass() : null;
  }

  async testPluginConnection(
    pluginName: string,
    config: PluginConfiguration,
  ): Promise<boolean> {
    try {
      const plugin = await this.createPluginInstance(pluginName, config);
      const result = await plugin.testConnection();
      await plugin.teardown();
      return result;
    } catch {
      return false;
    }
  }
}
