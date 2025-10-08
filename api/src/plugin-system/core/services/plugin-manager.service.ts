import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import {
  PluginContext,
  PluginScope,
  PluginLifecycle,
} from '../interfaces/plugin.interface';
import { PluginStorageService } from './plugin-storage.service';
import { PluginConfigService } from './plugin-config.service';
import { PluginRegistryService } from './plugin-registry.service';
import { PluginActivationService } from './plugin-activation.service';
import { PluginValidationService } from './plugin-validation.service';

@Injectable()
export class PluginManagerService implements OnModuleInit {
  private readonly logger = new Logger(PluginManagerService.name);
  private readonly activeHandlers = new Map<string, Set<string>>();

  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly storageService: PluginStorageService,
    private readonly configService: PluginConfigService,
    private readonly registryService: PluginRegistryService,
    private readonly activationService: PluginActivationService,
    private readonly validationService: PluginValidationService,
  ) {}

  async onModuleInit() {
    this.setupEventListeners();
    await this.initializeActivePlugins();
  }

  private async initializeActivePlugins() {
    try {
      this.logger.log('Initializing active plugins...');

      const allPlugins = this.registryService.getAllPlugins();

      for (const plugin of allPlugins) {
        const activations = await this.activationService.getActivations({
          organizationId: '',
          pluginId: plugin.metadata.id,
          enabled: true,
        });

        for (const activation of activations) {
          try {
            await this.handlePluginActivated({
              pluginId: activation.pluginId,
              organizationId: activation.organizationId,
              calendarId: activation.calendarId,
              activationId: activation.id,
            });
          } catch (error) {
            this.logger.error(
              `Failed to initialize plugin ${plugin.metadata.id} for activation ${activation.id}`,
              error.stack,
            );
          }
        }
      }

      this.logger.log(
        `Initialized ${this.activeHandlers.size} active plugin types`,
      );
    } catch (error) {
      this.logger.error('Failed to initialize active plugins', error.stack);
    }
  }

  private setupEventListeners() {
    this.eventEmitter.on('plugin.activated', (event) => {
      void this.handlePluginActivated(event);
    });

    this.eventEmitter.on('plugin.deactivated', (event) => {
      void this.handlePluginDeactivated(event);
    });

    this.eventEmitter.on('plugin.config_updated', (event) => {
      void this.handleConfigUpdated(event);
    });

    this.setupApplicationEventForwarding();
  }

  private async handlePluginActivated(event: {
    pluginId: string;
    organizationId: string;
    calendarId?: string;
    activationId: string;
  }) {
    const plugin = this.registryService.getPlugin(event.pluginId);
    if (!plugin) return;

    const activation = await this.activationService.getActivationById(
      event.activationId,
    );
    if (!activation) return;

    const context = await this.createPluginContext(event.pluginId, activation);

    this.emitLifecycleEvent(
      PluginLifecycle.BEFORE_ACTIVATE,
      event.pluginId,
      context,
    );

    if (plugin.instance.onActivate) {
      try {
        await plugin.instance.onActivate(context);
      } catch (error) {
        this.logger.error(`Failed to activate plugin ${event.pluginId}`, error);
        throw error;
      }
    }

    this.emitLifecycleEvent(
      PluginLifecycle.AFTER_ACTIVATE,
      event.pluginId,
      context,
    );

    this.registerActivationHandlers(event.pluginId, event.activationId);

    this.logger.log(
      `Plugin ${event.pluginId} activated for activation ${event.activationId}`,
    );
  }

  private async handlePluginDeactivated(event: {
    pluginId: string;
    organizationId: string;
    calendarId?: string;
    activationId: string;
  }) {
    const plugin = this.registryService.getPlugin(event.pluginId);
    if (!plugin) return;

    const activation = await this.activationService.getActivationById(
      event.activationId,
    );
    if (!activation) return;

    const context = await this.createPluginContext(event.pluginId, activation);

    this.emitLifecycleEvent(
      PluginLifecycle.BEFORE_DEACTIVATE,
      event.pluginId,
      context,
    );

    if (plugin.instance.onDeactivate) {
      try {
        await plugin.instance.onDeactivate(context);
      } catch (error) {
        this.logger.error(`Error during plugin deactivation`, error);
      }
    }

    this.emitLifecycleEvent(
      PluginLifecycle.AFTER_DEACTIVATE,
      event.pluginId,
      context,
    );

    this.unregisterActivationHandlers(event.pluginId, event.activationId);

    this.logger.log(
      `Plugin ${event.pluginId} deactivated for activation ${event.activationId}`,
    );
  }

  private async handleConfigUpdated(event: {
    pluginId: string;
    organizationId: string;
    calendarId?: string;
    activationId: string;
    config: Record<string, any>;
  }) {
    const plugin = this.registryService.getPlugin(event.pluginId);
    if (!plugin) return;

    const activation = await this.activationService.getActivationById(
      event.activationId,
    );
    if (!activation) return;

    const context = await this.createPluginContext(event.pluginId, activation);

    if (plugin.instance.onConfigUpdate) {
      try {
        const oldConfig = {
          ...activation.baseConfig,
          ...activation.localConfig,
        };
        await plugin.instance.onConfigUpdate(context, oldConfig);
      } catch (error) {
        this.logger.error(`Error during config update`, error);
        throw error;
      }
    }

    this.emitLifecycleEvent(
      PluginLifecycle.CONFIG_UPDATED,
      event.pluginId,
      context,
    );
  }

  private setupApplicationEventForwarding() {
    this.eventEmitter.on('appointment.**', (data) => {
      void this.forwardEventToPlugins('appointment.**', data);
    });

    this.eventEmitter.on('calendar.**', (data) => {
      void this.forwardEventToPlugins('calendar.**', data);
    });

    this.eventEmitter.on('user.**', (data) => {
      void this.forwardEventToPlugins('user.**', data);
    });
  }

  private async forwardEventToPlugins(eventPattern: string, data: any) {
    const event = data.event || eventPattern;

    for (const [pluginId, activationIds] of this.activeHandlers.entries()) {
      const plugin = this.registryService.getPlugin(pluginId);
      if (!plugin) continue;

      const eventHandlers =
        this.registryService.getPluginEventHandlers(pluginId);
      const hasHandler = eventHandlers.some((h) => h.event === event);

      if (!hasHandler && !plugin.instance.onEvent) continue;

      for (const activationId of activationIds) {
        const activation =
          await this.activationService.getActivationById(activationId);
        if (!activation || !activation.enabled) continue;

        if (!this.isEventRelevantToScope(event, data, activation)) continue;

        const context = await this.createPluginContext(pluginId, activation);

        try {
          const specificHandler = eventHandlers.find((h) => h.event === event);
          if (specificHandler) {
            const method = plugin.instance[specificHandler.method];
            if (method) {
              await method.call(plugin.instance, data, context);
            }
          } else if (plugin.instance.onEvent) {
            await plugin.instance.onEvent(event, data, context);
          }
        } catch (error) {
          this.logger.error(
            `Plugin ${pluginId} failed to handle event ${event} for activation ${activationId}`,
            error,
          );
        }
      }
    }
  }

  private isEventRelevantToScope(
    event: string,
    data: any,
    activation: any,
  ): boolean {
    if (activation.scope === PluginScope.ORGANIZATION) {
      return data.organizationId === activation.organizationId;
    }

    if (activation.scope === PluginScope.CALENDAR) {
      return (
        data.organizationId === activation.organizationId &&
        data.calendarId === activation.calendarId
      );
    }

    return false;
  }

  private registerActivationHandlers(pluginId: string, activationId: string) {
    if (!this.activeHandlers.has(pluginId)) {
      this.activeHandlers.set(pluginId, new Set());
      this.registerPluginScheduledJobs(pluginId);
    }
    this.activeHandlers.get(pluginId)!.add(activationId);
  }

  private unregisterActivationHandlers(pluginId: string, activationId: string) {
    const handlers = this.activeHandlers.get(pluginId);
    if (handlers) {
      handlers.delete(activationId);

      if (handlers.size === 0) {
        this.unregisterPluginScheduledJobs(pluginId);
        this.activeHandlers.delete(pluginId);
      }
    }
  }

  private registerPluginScheduledJobs(pluginId: string) {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) return;

    const scheduledJobs = this.registryService.getPluginScheduledJobs(pluginId);

    for (const { cron, method } of scheduledJobs) {
      const jobName = `${pluginId}_${method}`;

      const job = new CronJob(cron, async () => {
        const activationIds = this.activeHandlers.get(pluginId);
        if (!activationIds) return;

        for (const activationId of activationIds) {
          const activation =
            await this.activationService.getActivationById(activationId);
          if (!activation || !activation.enabled) continue;

          const context = await this.createPluginContext(pluginId, activation);

          try {
            await plugin.instance[method](context);
          } catch (error) {
            this.logger.error(
              `Plugin ${pluginId} scheduled job ${method} failed for activation ${activationId}`,
              error,
            );
          }
        }
      });

      this.schedulerRegistry.addCronJob(jobName, job);
      job.start();

      this.logger.log(`Registered scheduled job ${jobName} with cron: ${cron}`);
    }
  }

  private unregisterPluginScheduledJobs(pluginId: string) {
    const scheduledJobs = this.registryService.getPluginScheduledJobs(pluginId);

    for (const { method } of scheduledJobs) {
      const jobName = `${pluginId}_${method}`;

      if (this.schedulerRegistry.doesExist('cron', jobName)) {
        this.schedulerRegistry.deleteCronJob(jobName);
        this.logger.log(`Unregistered scheduled job ${jobName}`);
      }
    }
  }

  async getAvailablePlugins(organizationId: string) {
    const availablePlugins = this.registryService.getAllPlugins();

    const activations = await this.activationService.getActivations({
      organizationId,
    });

    return availablePlugins.map((plugin) => ({
      ...plugin.metadata,
      activations: activations
        .filter((a) => a.pluginId === plugin.metadata.id)
        .map((a) => ({
          id: a.id,
          scope: a.scope,
          calendarId: a.calendarId,
          enabled: a.enabled,
          activatedAt: a.createdAt,
        })),
    }));
  }

  async activatePlugin(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
    baseConfig?: Record<string, any>,
    localConfig?: Record<string, any>,
  ): Promise<string> {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    const hierarchicalSchema = plugin.instance.hierarchicalConfigSchema;

    if (baseConfig && hierarchicalSchema?.baseConfigSchema) {
      const validation = this.validationService.validateConfig(
        baseConfig,
        hierarchicalSchema.baseConfigSchema,
      );
      if (!validation.valid) {
        throw new Error(
          `Invalid base configuration: ${validation.errors.join(', ')}`,
        );
      }
    }

    if (localConfig && hierarchicalSchema?.scopedConfigSchema) {
      const validation = this.validationService.validateConfig(
        localConfig,
        hierarchicalSchema.scopedConfigSchema,
      );
      if (!validation.valid) {
        throw new Error(
          `Invalid local configuration: ${validation.errors.join(', ')}`,
        );
      }
    }

    if (baseConfig && plugin.instance.validateBaseConfig) {
      const validation = await plugin.instance.validateBaseConfig(baseConfig);
      if (!validation.valid) {
        throw new Error(
          `Invalid base configuration: ${validation.errors?.join(', ')}`,
        );
      }
    }

    if (localConfig && plugin.instance.validateScopedConfig) {
      const validation =
        await plugin.instance.validateScopedConfig(localConfig);
      if (!validation.valid) {
        throw new Error(
          `Invalid scoped configuration: ${validation.errors?.join(', ')}`,
        );
      }
    }

    const context = {
      organizationId,
      calendarId,
      scope: calendarId ? PluginScope.CALENDAR : PluginScope.ORGANIZATION,
    } as PluginContext;

    if (plugin.instance.checkRequirements) {
      const requirements = await plugin.instance.checkRequirements(context);
      if (!requirements.met) {
        throw new Error(
          `Missing requirements: ${requirements.missing?.join(', ')}`,
        );
      }
    }

    return await this.activationService.activatePlugin({
      pluginId,
      organizationId,
      calendarId,
      baseConfig,
      localConfig,
    });
  }

  async removePlugin(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
  ): Promise<void> {
    await this.activationService.removePlugin(
      pluginId,
      organizationId,
      calendarId,
    );
  }

  async updatePluginConfig(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
    baseConfig: Record<string, any>,
    localConfig: Record<string, any>,
  ): Promise<void> {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    const hierarchicalSchema = plugin.instance.hierarchicalConfigSchema;

    if (!calendarId && baseConfig && hierarchicalSchema?.baseConfigSchema) {
      const validation = this.validationService.validateConfig(
        baseConfig,
        hierarchicalSchema.baseConfigSchema,
      );
      if (!validation.valid) {
        throw new Error(
          `Invalid base configuration: ${validation.errors.join(', ')}`,
        );
      }
    }

    if (localConfig && hierarchicalSchema?.scopedConfigSchema) {
      const validation = this.validationService.validateConfig(
        localConfig,
        hierarchicalSchema.scopedConfigSchema,
      );
      if (!validation.valid) {
        throw new Error(
          `Invalid local configuration: ${validation.errors.join(', ')}`,
        );
      }
    }

    await this.activationService.updateActivationConfig(
      pluginId,
      organizationId,
      calendarId,
      baseConfig,
      localConfig,
    );
  }

  async checkPluginHealth(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ): Promise<{ healthy: boolean; message?: string }> {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      return { healthy: false, message: 'Plugin not found' };
    }

    const activation = await this.activationService.getEffectiveActivation(
      pluginId,
      organizationId,
      calendarId,
    );

    if (!activation) {
      return { healthy: false, message: 'Plugin not activated' };
    }

    if (!plugin.instance.healthCheck) {
      return { healthy: true, message: 'No health check defined' };
    }

    const context = await this.createPluginContext(pluginId, activation);

    try {
      const result = await plugin.instance.healthCheck(context);

      await this.activationService.updateHealthCheck(activation.id, result);

      return result;
    } catch (error) {
      const result = { healthy: false, message: error.message };
      await this.activationService.updateHealthCheck(activation.id, result);
      return result;
    }
  }

  private async createPluginContext(
    pluginId: string,
    activation: any,
  ): Promise<PluginContext> {
    const plugin = this.registryService.getPlugin(pluginId);
    const hierarchicalSchema = plugin?.instance.hierarchicalConfigSchema;

    return {
      organizationId: activation.organizationId,
      calendarId: activation.calendarId,
      userId: undefined,
      scope: activation.scope,
      config: await this.configService.getPluginConfig(
        pluginId,
        activation.organizationId,
        activation.calendarId,
        hierarchicalSchema,
      ),
      storage: this.storageService.getPluginStorage(
        pluginId,
        activation.organizationId,
        activation.calendarId,
      ),
      logger: this.createPluginLogger(pluginId),
      eventBus: this.createPluginEventBus(pluginId),
    };
  }

  private createPluginLogger(pluginId: string) {
    const logger = new Logger(`Plugin:${pluginId}`);
    return {
      debug: (message: string, context?: any) => logger.debug(message, context),
      info: (message: string, context?: any) => logger.log(message, context),
      warn: (message: string, context?: any) => logger.warn(message, context),
      error: (message: string, error?: Error, context?: any) =>
        logger.error(message, error?.stack, context),
    };
  }

  private createPluginEventBus(pluginId: string) {
    return {
      emit: (event: string, data: any) => {
        this.eventEmitter.emit(`plugin.${pluginId}.${event}`, data);
      },
      on: (event: string, handler: (data: any) => void | Promise<void>) => {
        this.eventEmitter.on(`plugin.${pluginId}.${event}`, (data) => {
          void Promise.resolve(handler(data));
        });
      },
      off: (event: string, handler: (data: any) => void | Promise<void>) => {
        this.eventEmitter.off(`plugin.${pluginId}.${event}`, (data) => {
          void Promise.resolve(handler(data));
        });
      },
    };
  }

  private emitLifecycleEvent(
    lifecycle: PluginLifecycle,
    pluginId: string,
    context: PluginContext,
  ) {
    this.eventEmitter.emit(`plugin.lifecycle.${lifecycle}`, {
      pluginId,
      context,
    });
  }

  getPluginStatistics() {
    return this.registryService.getStatistics();
  }

  async getOrganizationUsage(organizationId: string) {
    return this.activationService.getOrganizationStats(organizationId);
  }

  async getResolvedConfig(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ) {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    const hierarchicalSchema = plugin.instance.hierarchicalConfigSchema;
    const resolved = await this.configService.resolveHierarchicalConfig(
      pluginId,
      organizationId,
      calendarId,
      hierarchicalSchema,
    );

    return {
      config: resolved.config,
      sources: resolved.sources,
    };
  }

  async getConfigHierarchy(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ) {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    const hierarchicalSchema = plugin.instance.hierarchicalConfigSchema;
    const resolved = await this.configService.resolveHierarchicalConfig(
      pluginId,
      organizationId,
      calendarId,
      hierarchicalSchema,
    );

    return resolved.hierarchy;
  }

  getPluginSchema(pluginId: string) {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    return (
      plugin.instance.hierarchicalConfigSchema || {
        baseConfigSchema: undefined,
        scopedConfigSchema: undefined,
        inheritanceStrategy: undefined,
        inheritanceRules: {},
      }
    );
  }

  async getPluginSchemaWithInheritance(
    pluginId: string,
    organizationId: string,
    calendarId: string,
  ) {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    const schema = plugin.instance.hierarchicalConfigSchema || {
      baseConfigSchema: undefined,
      scopedConfigSchema: undefined,
      inheritanceStrategy: undefined,
      inheritanceRules: {},
    };

    const hierarchicalSchema = plugin.instance.hierarchicalConfigSchema;
    const orgResolved = await this.configService.resolveHierarchicalConfig(
      pluginId,
      organizationId,
      undefined,
      hierarchicalSchema,
    );

    this.logger.debug(
      `Got schema with inheritance for plugin ${pluginId} for calendar ${calendarId}`,
    );

    return {
      ...schema,
      inheritedConfig: orgResolved.config,
    };
  }
}
