import { Injectable, Logger, forwardRef, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PluginConfig } from '../entities/plugin-config.entity';
import { PluginSyncLog } from '../entities/plugin-sync-log.entity';
import { PluginFactoryService } from './plugin-factory.service';
import { AppointmentSyncDto } from '../dto/appointment-sync.dto';
import { SyncResult } from '../dto/sync-result.dto';
import { AvailabilitySlot, Plugin } from '../interfaces/plugin.interface';
import { PluginHealthStatus } from '../dto/plugin-health-status.dto';
import { PluginConfigService } from '@/plugins/services/plugin-config.service';
import { PluginRegistry } from '@/plugins/services/plugin-registry.service';
import { PluginErrorUtil, PluginErrorType } from '../utils/plugin-error.util';
import { CalendarPluginConfigService } from './calendar-plugin-config.service';

@Injectable()
export class PluginManagerService {
  private readonly logger = new Logger(PluginManagerService.name);
  private readonly activePlugins = new Map<
    string,
    { plugin: Plugin; lastAccessed: Date; accessCount: number }
  >();
  private readonly PLUGIN_CACHE_TTL = 30 * 60 * 1000;
  private readonly MAX_CACHED_PLUGINS = 50;
  private cleanupInterval?: NodeJS.Timeout;

  constructor(
    private readonly pluginFactory: PluginFactoryService,
    @InjectRepository(PluginConfig)
    private readonly configRepo: Repository<PluginConfig>,
    @InjectRepository(PluginSyncLog)
    private readonly syncLogRepo: Repository<PluginSyncLog>,
    private readonly configService: PluginConfigService,
    private readonly registry: PluginRegistry,
    @Inject(forwardRef(() => CalendarPluginConfigService))
    private readonly calendarPluginConfigService: CalendarPluginConfigService,
  ) {
    this.startPluginCacheCleanup();
  }

  async initPluginClasses(): Promise<void> {
    const configs = await this.configRepo.find({ where: { enabled: true } });

    for (const config of configs) {
      try {
        await this.getOrCreatePlugin(config);
      } catch (error) {
        const pluginError = PluginErrorUtil.createPluginError(
          error,
          PluginErrorType.CONFIGURATION_ERROR,
          { configId: config.id },
          config.pluginName,
          config.organizationId,
        );

        PluginErrorUtil.logError(pluginError, 'initPluginClasses');
      }
    }
  }

  async createAppointment(
    organizationId: string,
    appointment: AppointmentSyncDto,
  ): Promise<SyncResult[]> {
    const configs = await this.getEnabledConfigs(organizationId);
    const results: SyncResult[] = [];

    for (const config of configs) {
      try {
        const result = await this.createAppointmentWithPlugin(
          config,
          appointment,
        );
        results.push(result);
      } catch (error) {
        const pluginError = PluginErrorUtil.createPluginError(
          error,
          PluginErrorType.SYNC_ERROR,
          { appointmentId: appointment.id, operation: 'create' },
          config.pluginName,
          config.organizationId,
        );

        PluginErrorUtil.logError(pluginError, 'createAppointment');

        const userMessage = PluginErrorUtil.toUserFriendlyMessage(pluginError);
        results.push(SyncResult.failure([userMessage], 'Create failed'));
      }
    }

    return results;
  }

  async updateAppointment(
    organizationId: string,
    appointmentId: string,
    appointment: AppointmentSyncDto,
  ): Promise<SyncResult[]> {
    const configs = await this.getEnabledConfigs(organizationId);
    const results: SyncResult[] = [];

    for (const config of configs) {
      try {
        const result = await this.updateAppointmentWithPlugin(
          config,
          appointmentId,
          appointment,
        );
        results.push(result);
      } catch (error) {
        this.logger.error(
          `Failed to update appointment ${appointmentId} with plugin ${config.pluginName}: ${error.message}`,
        );
        results.push(SyncResult.failure([error.message], 'Update failed'));
      }
    }

    return results;
  }

  async deleteAppointment(
    organizationId: string,
    appointmentId: string,
  ): Promise<SyncResult[]> {
    const configs = await this.getEnabledConfigs(organizationId);
    const results: SyncResult[] = [];

    for (const config of configs) {
      try {
        const result = await this.deleteAppointmentWithPlugin(
          config,
          appointmentId,
        );
        results.push(result);
      } catch (error) {
        this.logger.error(
          `Failed to delete appointment ${appointmentId} with plugin ${config.pluginName}: ${error.message}`,
        );
        results.push(SyncResult.failure([error.message], 'Delete failed'));
      }
    }

    return results;
  }

  async fetchAppointments(
    organizationId: string,
    fromDate: Date,
    toDate: Date,
    pluginName?: string,
  ): Promise<{ pluginName: string; appointments: AppointmentSyncDto[] }[]> {
    let configs = await this.getEnabledConfigs(organizationId);

    if (pluginName) {
      configs = configs.filter((c) => c.pluginName === pluginName);
    }

    const results: {
      pluginName: string;
      appointments: AppointmentSyncDto[];
    }[] = [];

    for (const config of configs) {
      try {
        const plugin = await this.getOrCreatePlugin(config);

        const fetchOptions = {
          includePrivate: false,
          userEmail: config.credentials?.username || config.credentials?.email,
        };

        const appointments = await plugin.fetchAppointments(
          fromDate,
          toDate,
          fetchOptions,
        );
        results.push({ pluginName: config.pluginName, appointments });

        await this.logSync(
          config,
          'fetch',
          'success',
          undefined,
          appointments.length,
        );
      } catch (error) {
        this.logger.error(
          `Failed to fetch appointments from plugin ${config.pluginName}: ${error.message}`,
        );
        await this.logSync(config, 'fetch', 'failure', error.message);
      }
    }

    return results;
  }

  async fetchAppointmentsForCalendar(
    organizationId: string,
    calendarId: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<{ pluginName: string; appointments: AppointmentSyncDto[] }[]> {
    const results: {
      pluginName: string;
      appointments: AppointmentSyncDto[];
    }[] = [];

    try {
      const calendarConfigs =
        await this.calendarPluginConfigService.findByCalendar(calendarId);
      const enabledConfigs = calendarConfigs.filter((config) => config.enabled);

      this.logger.debug(
        `Found ${enabledConfigs.length} enabled calendar plugin configs for calendar ${calendarId}`,
      );

      for (const calendarConfig of enabledConfigs) {
        try {
          const mergedConfig =
            await this.calendarPluginConfigService.getMergedConfiguration(
              calendarId,
              calendarConfig.pluginName,
            );

          if (!mergedConfig) {
            this.logger.debug(
              `No merged configuration found for plugin ${calendarConfig.pluginName} on calendar ${calendarId}`,
            );
            continue;
          }

          const orgPluginConfigs = await this.getEnabledConfigs(organizationId);
          const orgPluginConfig = orgPluginConfigs.find(
            (config) => config.pluginName === calendarConfig.pluginName,
          );

          if (!orgPluginConfig) {
            this.logger.debug(
              `No organization plugin config found for ${calendarConfig.pluginName}`,
            );
            continue;
          }

          const plugin = await this.getOrCreatePlugin(orgPluginConfig);
          const fetchOptions = {
            includePrivate: false,
            userEmail:
              mergedConfig.credentials?.username ||
              mergedConfig.credentials?.email,
          };

          this.logger.debug(
            `Fetching appointments from plugin ${calendarConfig.pluginName} for calendar ${calendarId} with calendar-specific config`,
          );

          const appointments = await plugin.fetchAppointments(
            fromDate,
            toDate,
            fetchOptions,
            mergedConfig,
          );

          results.push({ pluginName: calendarConfig.pluginName, appointments });

          this.logger.debug(
            `Plugin ${calendarConfig.pluginName} returned ${appointments.length} appointments for calendar ${calendarId}`,
          );

          await this.logSync(
            orgPluginConfig,
            'fetch',
            'success',
            undefined,
            appointments.length,
          );
        } catch (error) {
          this.logger.error(
            `Failed to fetch appointments from plugin ${calendarConfig.pluginName} for calendar ${calendarId}: ${error.message}`,
          );
          const orgPluginConfigs = await this.getEnabledConfigs(organizationId);
          const orgPluginConfig = orgPluginConfigs.find(
            (config) => config.pluginName === calendarConfig.pluginName,
          );
          if (orgPluginConfig) {
            await this.logSync(
              orgPluginConfig,
              'fetch',
              'failure',
              error.message,
            );
          }
        }
      }
    } catch (error) {
      this.logger.error(
        `Error fetching calendar-specific appointments: ${error.message}`,
      );
    }

    return results;
  }

  async checkAvailability(
    organizationId: string,
    fromDate: Date,
    toDate: Date,
    userEmail?: string,
  ): Promise<{ pluginName: string; availability: AvailabilitySlot[] }[]> {
    const configs = await this.getEnabledConfigs(organizationId);
    const results: { pluginName: string; availability: AvailabilitySlot[] }[] =
      [];

    for (const config of configs) {
      try {
        const plugin = await this.getOrCreatePlugin(config);
        const availability = await plugin.checkAvailability(
          fromDate,
          toDate,
          userEmail,
        );
        results.push({ pluginName: config.pluginName, availability });
      } catch (error) {
        this.logger.error(
          `Failed to check availability with plugin ${config.pluginName}: ${error.message}`,
        );
      }
    }

    return results;
  }

  async getPluginHealth(
    organizationId: string,
  ): Promise<{ pluginName: string; health: PluginHealthStatus }[]> {
    const configs = await this.getEnabledConfigs(organizationId);
    const results: { pluginName: string; health: PluginHealthStatus }[] = [];

    for (const config of configs) {
      try {
        const plugin = await this.getOrCreatePlugin(config);
        const health = await plugin.getHealthStatus();
        results.push({ pluginName: config.pluginName, health });

        config.healthStatus = health.status;
        await this.configRepo.save(config);
      } catch (error) {
        this.logger.error(
          `Failed to get health status for plugin ${config.pluginName}: ${error.message}`,
        );
        results.push({
          pluginName: config.pluginName,
          health: {
            isHealthy: false,
            status: 'unhealthy',
            lastCheckedAt: new Date(),
            details: [
              {
                component: 'connection',
                status: 'error',
                message: error.message,
              },
            ],
          },
        });
      }
    }

    return results;
  }

  private async createAppointmentWithPlugin(
    config: PluginConfig,
    appointment: AppointmentSyncDto,
  ): Promise<SyncResult> {
    const startTime = Date.now();

    try {
      const plugin = await this.getOrCreatePlugin(config);
      const result = await plugin.createAppointment(appointment);

      const responseTime = Date.now() - startTime;

      await this.logSync(
        config,
        'create',
        result.success ? 'success' : 'failure',
        result.message,
        undefined,
        result.externalId,
        responseTime,
        result.errors,
        result.warnings,
      );

      if (result.success) {
        config.retryCount = 0;
        config.lastError = undefined;
        config.lastErrorAt = undefined;
      } else {
        config.retryCount++;
        config.lastError = result.errors?.join('; ') || 'Unknown error';
        config.lastErrorAt = new Date();
      }

      await this.configRepo.save(config);
      return result;
    } catch (error) {
      const responseTime = Date.now() - startTime;

      await this.logSync(
        config,
        'create',
        'failure',
        error.message,
        undefined,
        undefined,
        responseTime,
        [error.message],
      );

      config.retryCount++;
      config.lastError = error.message;
      config.lastErrorAt = new Date();
      await this.configRepo.save(config);

      throw error;
    }
  }

  private async updateAppointmentWithPlugin(
    config: PluginConfig,
    appointmentId: string,
    appointment: AppointmentSyncDto,
  ): Promise<SyncResult> {
    const startTime = Date.now();
    try {
      const plugin = await this.getOrCreatePlugin(config);
      const result = await plugin.updateAppointment(appointmentId, appointment);

      const responseTime = Date.now() - startTime;
      await this.logSync(
        config,
        'update',
        result.success ? 'success' : 'failure',
        result.message,
        undefined,
        result.externalId,
        responseTime,
      );

      return result;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      await this.logSync(
        config,
        'update',
        'failure',
        error.message,
        undefined,
        undefined,
        responseTime,
      );

      throw error;
    }
  }

  private async deleteAppointmentWithPlugin(
    config: PluginConfig,
    appointmentId: string,
  ): Promise<SyncResult> {
    const startTime = Date.now();
    try {
      const plugin = await this.getOrCreatePlugin(config);
      const result = await plugin.deleteAppointment(appointmentId);

      const responseTime = Date.now() - startTime;
      await this.logSync(
        config,
        'delete',
        result.success ? 'success' : 'failure',
        result.message,
        undefined,
        result.externalId,
        responseTime,
      );

      return result;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      await this.logSync(
        config,
        'delete',
        'failure',
        error.message,
        undefined,
        undefined,
        responseTime,
      );

      throw error;
    }
  }

  private async getOrCreatePlugin(config: PluginConfig): Promise<Plugin> {
    const cacheKey = `${config.organizationId}:${config.pluginName}`;

    const cachedEntry = this.activePlugins.get(cacheKey);
    if (cachedEntry) {
      cachedEntry.lastAccessed = new Date();
      cachedEntry.accessCount++;
      return cachedEntry.plugin;
    }

    if (this.activePlugins.size >= this.MAX_CACHED_PLUGINS) {
      await this.evictLeastRecentlyUsedPlugins();
    }

    const pluginConfig = {
      organizationId: config.organizationId,
      credentials: config.credentials,
      settings: config.settings,
      metadata: config.metadata,
    };

    try {
      const plugin = await this.pluginFactory.createPlugin(
        config.pluginName,
        pluginConfig,
      );

      this.activePlugins.set(cacheKey, {
        plugin,
        lastAccessed: new Date(),
        accessCount: 1,
      });

      this.logger.debug(
        `Created and cached plugin ${config.pluginName} for org ${config.organizationId}`,
      );
      return plugin;
    } catch (error) {
      const pluginError = PluginErrorUtil.createPluginError(
        error,
        PluginErrorType.CONFIGURATION_ERROR,
        { configId: config.id },
        config.pluginName,
        config.organizationId,
      );

      PluginErrorUtil.logError(pluginError, 'getOrCreatePlugin');
      throw error;
    }
  }

  private async getEnabledConfigs(
    organizationId: string,
  ): Promise<PluginConfig[]> {
    return await this.configRepo.find({
      where: { organizationId, enabled: true },
      order: { pluginName: 'ASC' },
    });
  }

  private async logSync(
    config: PluginConfig,
    operationType: 'create' | 'update' | 'delete' | 'fetch',
    syncStatus: 'success' | 'failure' | 'warning',
    message?: string,
    recordCount?: number,
    externalId?: string,
    responseTimeMs?: number,
    errors?: string[],
    warnings?: string[],
  ): Promise<void> {
    const log = this.syncLogRepo.create({
      pluginConfigId: config.id,
      organizationId: config.organizationId,
      appointmentId: externalId || 'batch-operation',
      externalId,
      operationType,
      syncStatus,
      message,
      errors,
      warnings,
      responseTimeMs,
      metadata: recordCount ? { recordCount } : undefined,
    });

    await this.syncLogRepo.save(log);
  }

  async cleanup(): Promise<void> {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
    }

    for (const [key, entry] of this.activePlugins.entries()) {
      try {
        await entry.plugin.teardown();
        this.activePlugins.delete(key);
      } catch (error) {
        this.logger.error(`Failed to teardown plugin ${key}: ${error.message}`);
      }
    }
  }

  private startPluginCacheCleanup(): void {
    this.cleanupInterval = setInterval(
      () => {
        this.cleanupExpiredPlugins().catch((error) => {
          this.logger.error(`Plugin cache cleanup failed: ${error.message}`);
        });
      },
      10 * 60 * 1000,
    );
  }

  private async cleanupExpiredPlugins(): Promise<void> {
    const now = new Date();
    const expiredKeys: string[] = [];

    for (const [key, entry] of this.activePlugins.entries()) {
      const timeSinceLastAccess = now.getTime() - entry.lastAccessed.getTime();
      if (timeSinceLastAccess > this.PLUGIN_CACHE_TTL) {
        expiredKeys.push(key);
      }
    }

    if (expiredKeys.length > 0) {
      this.logger.debug(`Cleaning up ${expiredKeys.length} expired plugins`);

      for (const key of expiredKeys) {
        const entry = this.activePlugins.get(key);
        if (entry) {
          try {
            await entry.plugin.teardown();
            this.activePlugins.delete(key);
          } catch (error) {
            this.logger.error(
              `Failed to teardown expired plugin ${key}: ${error.message}`,
            );
          }
        }
      }
    }
  }

  private async evictLeastRecentlyUsedPlugins(): Promise<void> {
    const entries = Array.from(this.activePlugins.entries()).sort((a, b) => {
      const timeDiff =
        a[1].lastAccessed.getTime() - b[1].lastAccessed.getTime();
      if (timeDiff !== 0) return timeDiff;

      return a[1].accessCount - b[1].accessCount;
    });

    const countToRemove = Math.ceil(this.activePlugins.size * 0.25);
    const pluginsToRemove = entries.slice(0, countToRemove);

    this.logger.debug(`Evicting ${countToRemove} least recently used plugins`);

    for (const [key, entry] of pluginsToRemove) {
      try {
        await entry.plugin.teardown();
        this.activePlugins.delete(key);
      } catch (error) {
        this.logger.error(
          `Failed to teardown evicted plugin ${key}: ${error.message}`,
        );
      }
    }
  }

  getCacheStatistics(): {
    totalCached: number;
    maxCapacity: number;
    cacheHitRate: number;
    averageAccessCount: number;
  } {
    const totalAccesses = Array.from(this.activePlugins.values()).reduce(
      (sum, entry) => sum + entry.accessCount,
      0,
    );

    const averageAccessCount =
      this.activePlugins.size > 0 ? totalAccesses / this.activePlugins.size : 0;

    return {
      totalCached: this.activePlugins.size,
      maxCapacity: this.MAX_CACHED_PLUGINS,
      cacheHitRate: 0,
      averageAccessCount,
    };
  }
}
