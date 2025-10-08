import { Injectable, Logger, Type } from '@nestjs/common';
import {
  Plugin,
  PluginMetadata,
  RegisteredPlugin,
  PluginCategory,
} from '../interfaces/plugin.interface';
import { PluginValidationService } from './plugin-validation.service';

@Injectable()
export class PluginRegistryService {
  private readonly logger = new Logger(PluginRegistryService.name);
  private readonly plugins = new Map<string, RegisteredPlugin>();

  constructor(private readonly validationService: PluginValidationService) {}

  registerPlugin(pluginClass: Type<Plugin>): void {
    try {
      const metadata = Reflect.getMetadata(
        'plugin:metadata',
        pluginClass,
      ) as PluginMetadata;

      if (!metadata) {
        throw new Error(
          `Plugin ${pluginClass.name} is missing @PluginDecorator metadata`,
        );
      }

      const validation = this.validationService.validateMetadata(metadata);
      if (!validation.valid) {
        throw new Error(
          `Invalid plugin metadata: ${validation.errors.join(', ')}`,
        );
      }

      if (this.plugins.has(metadata.id)) {
        throw new Error(`Plugin with ID ${metadata.id} is already registered`);
      }

      const instance = new pluginClass();

      this.plugins.set(metadata.id, {
        metadata,
        instance,
        class: pluginClass,
      });

      this.logger.log(
        `Registered plugin: ${metadata.name} (${metadata.id}) v${metadata.version}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to register plugin ${pluginClass.name}`,
        error.stack,
      );
      throw error;
    }
  }

  registerPlugins(pluginClasses: Type<Plugin>[]): void {
    for (const pluginClass of pluginClasses) {
      this.registerPlugin(pluginClass);
    }
  }

  getPlugin(pluginId: string): RegisteredPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  getAllPlugins(): RegisteredPlugin[] {
    return Array.from(this.plugins.values());
  }

  getPluginsByCategory(category: PluginCategory): RegisteredPlugin[] {
    return this.getAllPlugins().filter(
      (plugin) => plugin.metadata.category === category,
    );
  }

  getPluginEventHandlers(
    pluginId: string,
  ): Array<{ event: string; method: string }> {
    const plugin = this.getPlugin(pluginId);
    if (!plugin) {
      return [];
    }

    return Reflect.getMetadata('plugin:events', plugin.class) || [];
  }

  getPluginScheduledJobs(
    pluginId: string,
  ): Array<{ cron: string; method: string }> {
    const plugin = this.getPlugin(pluginId);
    if (!plugin) {
      return [];
    }

    return Reflect.getMetadata('plugin:scheduled', plugin.class) || [];
  }

  getStatistics(): {
    totalPlugins: number;
    byCategory: Record<string, number>;
    withScheduling: number;
    withStorage: number;
  } {
    const plugins = this.getAllPlugins();

    const byCategory: Record<string, number> = {};
    let withScheduling = 0;
    let withStorage = 0;

    for (const plugin of plugins) {
      const category = plugin.metadata.category;
      byCategory[category] = (byCategory[category] || 0) + 1;

      if (plugin.metadata.capabilities.scheduling) withScheduling++;
      if (plugin.metadata.capabilities.dataStorage) withStorage++;
    }

    return {
      totalPlugins: plugins.length,
      byCategory,
      withScheduling,
      withStorage,
    };
  }

  searchPlugins(query: string): RegisteredPlugin[] {
    const lowerQuery = query.toLowerCase();

    return this.getAllPlugins().filter((plugin) => {
      return (
        plugin.metadata.name.toLowerCase().includes(lowerQuery) ||
        plugin.metadata.description.toLowerCase().includes(lowerQuery) ||
        plugin.metadata.id.toLowerCase().includes(lowerQuery) ||
        plugin.metadata.tags?.some((tag) =>
          tag.toLowerCase().includes(lowerQuery),
        )
      );
    });
  }

  hasPlugin(pluginId: string): boolean {
    return this.plugins.has(pluginId);
  }

  getPluginCount(): number {
    return this.plugins.size;
  }
}
