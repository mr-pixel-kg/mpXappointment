import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { join } from 'path';
import { existsSync } from 'fs';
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
import { AppointmentPluginSyncService } from '@/modules/appointments/services/appointment-plugin-sync.service';

@Injectable()
export class PluginManagerService implements OnModuleInit {
  private readonly activeHandlers = new Map<string, Set<string>>();

  constructor(
    @InjectPinoLogger(PluginManagerService.name)
    private readonly logger: PinoLogger,
    private readonly eventEmitter: EventEmitter2,
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly storageService: PluginStorageService,
    private readonly configService: PluginConfigService,
    private readonly registryService: PluginRegistryService,
    private readonly activationService: PluginActivationService,
    private readonly validationService: PluginValidationService,
    @Inject(AppointmentPluginSyncService)
    private readonly syncService: AppointmentPluginSyncService,
  ) {}

  async onModuleInit() {
    this.setupEventListeners();
    await this.initializeActivePlugins();
  }

  private async initializeActivePlugins() {
    try {
      this.logger.info('Initializing active plugins...');

      const allPlugins = this.registryService.getAllPlugins();
      this.logger.info(`Found ${allPlugins.length} registered plugins`);

      for (const plugin of allPlugins) {
        this.logger.debug(
          `Checking activations for plugin ${plugin.metadata.id}`,
        );

        const activations = await this.activationService.getActivations({
          pluginId: plugin.metadata.id,
          enabled: true,
        });

        this.logger.info(
          `Found ${activations.length} activations for plugin ${plugin.metadata.id}`,
        );

        for (const activation of activations) {
          const fullActivation = await this.activationService.getActivationById(
            activation.id,
            true,
          );

          if (!fullActivation) continue;

          this.logger.debug(
            `Initializing activation ${fullActivation.id} for plugin ${plugin.metadata.id} (org: ${fullActivation.organization.id}, cal: ${fullActivation.calendar?.id})`,
          );

          try {
            await this.handlePluginActivated({
              pluginId: fullActivation.pluginId,
              organizationId: fullActivation.organization.id,
              calendarId: fullActivation.calendar?.id,
              activationId: fullActivation.id,
            });
          } catch (error) {
            this.logger.error(
              `Failed to initialize plugin ${plugin.metadata.id} for activation ${fullActivation.id}`,
              error.stack,
            );
          }
        }
      }

      this.logger.info(
        `Initialized ${this.activeHandlers.size} active plugin types (total activations: ${Array.from(this.activeHandlers.values()).reduce((sum, set) => sum + set.size, 0)})`,
      );
    } catch (error) {
      this.logger.error('Failed to initialize active plugins', error.stack);
    }
  }

  private setupEventListeners() {
    this.eventEmitter.on('plugin.activated', (event) => {
      this.handlePluginActivated(event).catch((error) => {
        this.logger.error(
          `Unhandled error in plugin.activated event handler for ${event.pluginId}`,
          error.stack,
        );
      });
    });

    this.eventEmitter.on('plugin.deactivated', (event) => {
      this.handlePluginDeactivated(event).catch((error) => {
        this.logger.error(
          `Unhandled error in plugin.deactivated event handler for ${event.pluginId}`,
          error.stack,
        );
      });
    });

    this.eventEmitter.on('plugin.config_updated', (event) => {
      this.handleConfigUpdated(event).catch((error) => {
        this.logger.error(
          `Unhandled error in plugin.config_updated event handler for ${event.pluginId}`,
          error.stack,
        );
      });
    });

    this.setupApplicationEventForwarding();
  }

  private async handlePluginActivated(event: {
    pluginId: string;
    organizationId: string;
    calendarId?: string;
    activationId: string;
  }) {
    this.logger.debug(
      `Handling plugin.activated event for ${event.pluginId} (activation: ${event.activationId})`,
    );

    const plugin = this.registryService.getPlugin(event.pluginId);
    if (!plugin) {
      this.logger.warn(
        `Plugin ${event.pluginId} not found in registry during activation`,
      );
      return;
    }

    const activation = await this.activationService.getActivationById(
      event.activationId,
      true,
    );
    if (!activation) {
      this.logger.warn(
        `Activation ${event.activationId} not found for plugin ${event.pluginId}`,
      );
      return;
    }

    this.logger.debug(
      `Creating plugin context for ${event.pluginId} (orgId: ${event.organizationId}, calId: ${event.calendarId})`,
    );

    const context = await this.createPluginContext(event.pluginId, activation);

    this.emitLifecycleEvent(
      PluginLifecycle.BEFORE_ACTIVATE,
      event.pluginId,
      context,
    );

    if (plugin.instance.onActivate) {
      try {
        this.logger.debug(`Calling onActivate for plugin ${event.pluginId}`);
        await plugin.instance.onActivate(context);
      } catch (error) {
        this.logger.error(
          `Failed to activate plugin ${event.pluginId}`,
          error.stack,
        );

        try {
          await this.activationService.updateHealthCheck(event.activationId, {
            healthy: false,
            message: `Activation failed: ${error.message}`,
          });

          this.logger.warn(
            `Plugin ${event.pluginId} activation ${event.activationId} marked as unhealthy`,
          );
        } catch (dbError) {
          this.logger.error(
            `Failed to update health status for activation ${event.activationId}`,
            dbError.stack,
          );
        }

        return;
      }
    }

    this.emitLifecycleEvent(
      PluginLifecycle.AFTER_ACTIVATE,
      event.pluginId,
      context,
    );

    this.logger.debug(
      `Registering activation handlers for ${event.pluginId} (activation: ${event.activationId})`,
    );

    this.registerActivationHandlers(event.pluginId, event.activationId);

    this.logger.info(
      `Plugin ${event.pluginId} activated for activation ${event.activationId} (activeHandlers size: ${this.activeHandlers.size})`,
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
      true,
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

    this.logger.info(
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
      true,
    );
    if (!activation) return;

    const context = await this.createPluginContext(event.pluginId, activation);

    if (plugin.instance.onConfigUpdate) {
      try {
        const oldConfig = { ...activation.scopeConfig };
        await plugin.instance.onConfigUpdate(context, oldConfig);
      } catch (error) {
        this.logger.error(
          `Error during config update for plugin ${event.pluginId}`,
          error.stack,
        );
        return;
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

    this.logger.debug(
      `Forwarding event ${event} to plugins (activeHandlers: ${this.activeHandlers.size})`,
    );

    for (const [pluginId, activationIds] of this.activeHandlers.entries()) {
      this.logger.debug(
        `Checking plugin ${pluginId} (activations: ${activationIds.size})`,
      );

      const plugin = this.registryService.getPlugin(pluginId);
      if (!plugin) {
        this.logger.warn(`Plugin ${pluginId} not found in registry`);
        continue;
      }

      const eventHandlers =
        this.registryService.getPluginEventHandlers(pluginId);
      const hasHandler = eventHandlers.some((h) => h.event === event);

      this.logger.debug(
        `Plugin ${pluginId} has ${eventHandlers.length} event handlers, hasHandler for ${event}: ${hasHandler}`,
      );

      if (!hasHandler && !plugin.instance.onEvent) {
        this.logger.debug(
          `Plugin ${pluginId} has no handler for ${event}, skipping`,
        );
        continue;
      }

      for (const activationId of activationIds) {
        const activation = await this.activationService.getActivationById(
          activationId,
          true,
        );
        if (!activation || !activation.enabled) {
          this.logger.debug(
            `Activation ${activationId} not found or disabled, skipping`,
          );
          continue;
        }

        this.logger.debug(
          `Checking scope for activation ${activationId}: scope=${activation.scope}, orgId=${activation.organization.id}, calId=${activation.calendar?.id}`,
        );

        if (!this.isEventRelevantToScope(event, data, activation)) {
          this.logger.debug(
            `Event not relevant to activation ${activationId} scope, skipping`,
          );
          continue;
        }

        this.logger.debug(
          `Forwarding event ${event} to plugin ${pluginId} activation ${activationId}`,
        );

        const context = await this.createPluginContext(pluginId, activation);

        try {
          const specificHandler = eventHandlers.find((h) => h.event === event);
          if (specificHandler) {
            const method = plugin.instance[specificHandler.method];
            if (method) {
              await method.call(plugin.instance, data, context);
              this.logger.debug(
                `Successfully called handler ${specificHandler.method} for event ${event}`,
              );
            }
          } else if (plugin.instance.onEvent) {
            await plugin.instance.onEvent(event, data, context);
            this.logger.debug(`Successfully called onEvent for event ${event}`);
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
    const activationOrgId = activation.organization.id;
    const activationCalId = activation.calendar?.id;

    this.logger.debug(
      `Scope check: activation.scope=${activation.scope}, data.orgId=${data.organizationId}, data.calId=${data.calendarId}, activation.orgId=${activationOrgId}, activation.calId=${activationCalId}`,
    );

    if (activation.scope === PluginScope.ORGANIZATION) {
      const isRelevant = data.organizationId === activationOrgId;
      this.logger.debug(
        `Organization scope check: ${isRelevant} (${data.organizationId} === ${activationOrgId})`,
      );
      return isRelevant;
    }

    if (activation.scope === PluginScope.CALENDAR) {
      const isRelevant =
        data.organizationId === activationOrgId &&
        data.calendarId === activationCalId;
      this.logger.debug(
        `Calendar scope check: ${isRelevant} (orgMatch: ${data.organizationId === activationOrgId}, calMatch: ${data.calendarId === activationCalId})`,
      );
      return isRelevant;
    }

    this.logger.debug(`Unknown scope: ${activation.scope}, returning false`);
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
          const activation = await this.activationService.getActivationById(
            activationId,
            true,
          );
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

      this.logger.info(
        `Registered scheduled job ${jobName} with cron: ${cron}`,
      );
    }
  }

  private unregisterPluginScheduledJobs(pluginId: string) {
    const scheduledJobs = this.registryService.getPluginScheduledJobs(pluginId);

    for (const { method } of scheduledJobs) {
      const jobName = `${pluginId}_${method}`;

      if (this.schedulerRegistry.doesExist('cron', jobName)) {
        this.schedulerRegistry.deleteCronJob(jobName);
        this.logger.info(`Unregistered scheduled job ${jobName}`);
      }
    }
  }

  async getAvailablePlugins(organizationId: string) {
    const availablePlugins = this.registryService.getAllPlugins();

    const activations = await this.activationService.getActivations({
      organizationId,
    });

    const fullActivations = await Promise.all(
      activations.map((a) =>
        this.activationService.getActivationById(a.id, true),
      ),
    );

    return availablePlugins.map((plugin) => ({
      ...plugin.metadata,
      logoUrl: this.getPluginLogoUrl(plugin.metadata.id),
      activations: fullActivations
        .filter((a) => a && a.pluginId === plugin.metadata.id)
        .map((a) => ({
          id: a!.id,
          scope: a!.scope,
          calendarId: a!.calendar?.id,
          enabled: a!.enabled,
          activatedAt: a!.activatedAt,
        })),
    }));
  }

  private getPluginLogoUrl(pluginId: string): string | undefined {
    const pluginPath = join(__dirname, '..', '..', 'plugins', pluginId);

    const logoFormats = ['logo.svg', 'logo.png', 'logo.jpg', 'logo.jpeg'];

    for (const format of logoFormats) {
      const logoPath = join(pluginPath, format);
      if (existsSync(logoPath)) {
        return `/assets/plugins/${pluginId}/${format}`;
      }
    }

    return undefined;
  }

  async activatePlugin(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
    sharedConfig?: Record<string, any>,
    scopeConfig?: Record<string, any>,
    sharedOverrides?: Record<string, any>,
  ): Promise<string> {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    const existingRegistration = await this.activationService.getRegistration(
      pluginId,
      organizationId,
    );

    if (!existingRegistration && sharedConfig) {
      await this.activationService.registerPlugin(
        pluginId,
        organizationId,
        sharedConfig,
      );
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

    return await this.activationService.activatePlugin(
      pluginId,
      organizationId,
      calendarId,
      scopeConfig,
      sharedOverrides,
    );
  }

  async removePlugin(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
  ): Promise<void> {
    if (calendarId) {
      await this.activationService.deactivatePlugin(
        pluginId,
        organizationId,
        calendarId,
      );
    } else {
      await this.activationService.unregisterPlugin(pluginId, organizationId);
    }
  }

  async updatePluginConfig(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
    scopeConfig?: Record<string, any>,
    sharedOverrides?: Record<string, any>,
  ): Promise<void> {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    await this.activationService.updateActivationConfig(
      pluginId,
      organizationId,
      calendarId,
      scopeConfig,
      sharedOverrides,
    );
  }

  async checkPluginHealth(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ): Promise<{ healthy: boolean; message?: string; responseTimeMs?: number }> {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      return { healthy: false, message: 'Plugin not found' };
    }

    const activation = await this.activationService.getActivation(
      pluginId,
      organizationId,
      calendarId,
      true,
    );

    if (!activation) {
      return { healthy: false, message: 'Plugin not activated' };
    }

    if (!plugin.instance.healthCheck) {
      return { healthy: true, message: 'No health check defined' };
    }

    const context = await this.createPluginContext(pluginId, activation);

    try {
      const startTime = Date.now();
      const result = await plugin.instance.healthCheck(context);
      const responseTimeMs = Date.now() - startTime;

      const healthCheckData = {
        ...result,
        responseTimeMs,
      };

      await this.activationService.updateHealthCheck(
        activation.id,
        healthCheckData,
      );

      return healthCheckData;
    } catch (error) {
      const responseTimeMs = Date.now();
      const result = {
        healthy: false,
        message: error.message,
        responseTimeMs,
        errorDetails: {
          name: error.name,
          stack: error.stack,
          ...error,
        },
      };
      await this.activationService.updateHealthCheck(activation.id, result);
      return result;
    }
  }

  private async createPluginContext(
    pluginId: string,
    activation: any,
  ): Promise<PluginContext> {
    const organizationId = activation.organization.id;
    const calendarId = activation.calendar?.id;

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
      syncService: this.syncService,
    };
  }

  private createPluginLogger(pluginId: string) {
    const logger = new PinoLogger({ renameContext: `Plugin:${pluginId}` });
    return {
      debug: (message: string, context?: any) => logger.debug(message, context),
      info: (message: string, context?: any) => logger.info(message, context),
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

    const resolved = await this.configService.resolveConfig(
      pluginId,
      organizationId,
      calendarId,
    );

    return {
      config: resolved.config,
      sources: resolved.sources,
    };
  }

  getPluginSchema(pluginId: string) {
    const plugin = this.registryService.getPlugin(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    return plugin.instance.configSchema || {};
  }
}
