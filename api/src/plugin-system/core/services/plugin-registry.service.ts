import { Injectable, Type } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import {
  Plugin,
  PluginMetadata,
  RegisteredPlugin,
  PluginDataType,
  DataProviderCapability,
} from '../interfaces/plugin.interface';
import { PluginValidationService } from './plugin-validation.service';

@Injectable()
export class PluginRegistryService {
  private readonly plugins = new Map<string, RegisteredPlugin>();

  constructor(
    @InjectPinoLogger(PluginRegistryService.name)
    private readonly logger: PinoLogger,
    private readonly validationService: PluginValidationService,
  ) {}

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

      this.logger.info(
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

  getPluginDataProviders(pluginId: string): DataProviderCapability[] {
    const plugin = this.getPlugin(pluginId);
    if (!plugin) {
      return [];
    }

    const decoratorProviders =
      Reflect.getMetadata('plugin:dataProviders', plugin.class) || [];

    const explicitProviders = plugin.instance.dataProviders || [];

    const allProviders = [...decoratorProviders, ...explicitProviders];

    const seen = new Set<string>();
    return allProviders.filter((provider) => {
      const key = `${provider.type}:${provider.method}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  getPluginsByDataType(dataType: PluginDataType): RegisteredPlugin[] {
    return this.getAllPlugins().filter((plugin) => {
      const providers = this.getPluginDataProviders(plugin.metadata.id);
      return providers.some((provider) => provider.type === dataType);
    });
  }

  getAllDataProviders(): Map<string, DataProviderCapability[]> {
    const providerMap = new Map<string, DataProviderCapability[]>();

    for (const plugin of this.getAllPlugins()) {
      const providers = this.getPluginDataProviders(plugin.metadata.id);
      if (providers.length > 0) {
        providerMap.set(plugin.metadata.id, providers);
      }
    }

    return providerMap;
  }

  getStatistics(): {
    totalPlugins: number;
  } {
    const plugins = this.getAllPlugins();

    return {
      totalPlugins: plugins.length,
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
