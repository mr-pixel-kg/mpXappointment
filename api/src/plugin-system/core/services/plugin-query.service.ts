import { Injectable, Logger } from '@nestjs/common';
import { PluginRegistryService } from './plugin-registry.service';
import { PluginActivationService } from './plugin-activation.service';
import { PluginConfigService } from './plugin-config.service';
import { PluginStorageService } from './plugin-storage.service';
import {
  PluginContext,
  PluginDataType,
  PluginDataQuery,
} from '../interfaces/plugin.interface';

@Injectable()
export class PluginQueryService {
  private readonly logger = new Logger(PluginQueryService.name);

  constructor(
    private readonly registryService: PluginRegistryService,
    private readonly activationService: PluginActivationService,
    private readonly configService: PluginConfigService,
    private readonly storageService: PluginStorageService,
  ) {}

  private async createPluginContext(
    pluginId: string,
    activation: any,
  ): Promise<PluginContext> {
    const organizationId =
      activation.organization?.id || activation.organizationId;
    const calendarId = activation.calendar?.id || activation.calendarId;

    this.logger.debug(`[CONFIG DEBUG] Creating plugin context`, {
      pluginId,
      activationId: activation.id,
      scope: activation.scope,
      organizationId,
      calendarId,
      hasOrganizationRelation: !!activation.organization,
      hasCalendarRelation: !!activation.calendar,
    });

    const resolved = await this.configService.resolveConfig(
      pluginId,
      organizationId,
      calendarId,
    );

    return {
      organizationId,
      calendarId,
      userId: undefined,
      scope: activation.scope,
      config: resolved.config,
      storage: this.storageService.getPluginStorage(
        pluginId,
        organizationId,
        calendarId,
      ),
      logger: this.createPluginLogger(pluginId),
      eventBus: this.createPluginEventBus(pluginId),
    };
  }

  private createPluginLogger(pluginId: string) {
    const logger = new Logger(`Plugin:${pluginId}:Query`);
    return {
      debug: (message: string, context?: any) => logger.debug(message, context),
      info: (message: string, context?: any) => logger.log(message, context),
      warn: (message: string, context?: any) => logger.warn(message, context),
      error: (message: string, error?: Error, context?: any) =>
        logger.error(message, error?.stack, context),
    };
  }

  private createPluginEventBus(_pluginId: string) {
    return {
      emit: () => {},
      on: () => {},
      off: () => {},
    };
  }

  async queryData<T = any>(
    dataType: PluginDataType,
    query: PluginDataQuery,
  ): Promise<T[]> {
    try {
      this.logger.debug(`Querying plugins for data type: ${dataType}`, query);

      const providingPlugins =
        this.registryService.getPluginsByDataType(dataType);

      if (providingPlugins.length === 0) {
        this.logger.debug(`No plugins provide data type: ${dataType}`);
        return [];
      }

      this.logger.debug(
        `Found ${providingPlugins.length} plugins that provide ${dataType}`,
      );

      const activations = await this.activationService.getActivations({
        organizationId: query.organizationId || '',
        calendarId: query.calendarId,
        enabled: true,
      });

      const allData: T[] = [];

      for (const activation of activations) {
        this.logger.debug(
          `[CONFIG DEBUG] Processing activation for plugin ${activation.pluginId}`,
          {
            activationId: activation.id,
            scope: activation.scope,
            calendarId: activation.calendar?.id,
            organizationId: activation.organization?.id,
          },
        );

        const plugin = this.registryService.getPlugin(activation.pluginId);

        if (!plugin) {
          this.logger.warn(
            `Plugin ${activation.pluginId} not found in registry`,
          );
          continue;
        }

        const providers = this.registryService.getPluginDataProviders(
          activation.pluginId,
        );
        const provider = providers.find((p) => p.type === dataType);

        if (!provider) {
          this.logger.debug(
            `Plugin ${activation.pluginId} does not provide ${dataType}`,
          );
          continue;
        }

        const providerMethod = plugin.instance[provider.method];

        if (typeof providerMethod !== 'function') {
          this.logger.warn(
            `Plugin ${activation.pluginId} has invalid provider method: ${provider.method}`,
          );
          continue;
        }

        try {
          const context = await this.createPluginContext(
            activation.pluginId,
            activation,
          );

          let data: T[];

          if (dataType === PluginDataType.APPOINTMENTS) {
            if (!query.fromDate || !query.toDate) {
              this.logger.warn(
                `Skipping ${activation.pluginId}: fromDate and toDate required for appointments`,
              );
              continue;
            }
            data = await providerMethod.call(
              plugin.instance,
              query.fromDate,
              query.toDate,
              context,
            );
          } else {
            data = await providerMethod.call(plugin.instance, query, context);
          }

          if (Array.isArray(data)) {
            this.logger.debug(
              `Plugin ${activation.pluginId} returned ${data.length} items for ${dataType}`,
            );
            allData.push(...data);
          } else {
            this.logger.warn(
              `Plugin ${activation.pluginId} returned non-array data for ${dataType}`,
            );
          }
        } catch (error) {
          this.logger.error(
            `Failed to fetch ${dataType} from plugin ${activation.pluginId}`,
            error.stack,
          );
        }
      }

      this.logger.debug(
        `Total ${dataType} items fetched: ${allData.length} from ${activations.length} activations`,
      );

      return allData;
    } catch (error) {
      this.logger.error(
        `Failed to query plugins for data type ${dataType}`,
        error.stack,
      );
      return [];
    }
  }
}
