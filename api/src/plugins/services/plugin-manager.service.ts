import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PluginConfig } from '../entities/plugin-config.entity';
import { PluginSyncLog } from '../entities/plugin-sync-log.entity';
import { PluginFactory } from './plugin-factory.service';
import { ConfigManager } from './config-manager.service';
import { AppointmentPluginSyncService } from '@/modules/appointments/services/appointment-plugin-sync.service';
import { AppointmentSyncDto } from '../dto/appointment-sync.dto';
import { SyncResult } from '../dto/sync-result.dto';
import { AvailabilitySlot, Plugin } from '../interfaces/plugin.interface';
import { PluginHealthStatus } from '../dto/plugin-health-status.dto';

interface CachedPlugin {
  plugin: Plugin;
  lastAccessed: Date;
  accessCount: number;
}

@Injectable()
export class PluginManager {
  private readonly logger = new Logger(PluginManager.name);
  private readonly pluginCache = new Map<string, CachedPlugin>();
  private readonly CACHE_TTL = 30 * 60 * 1000; // 30 min
  private readonly MAX_CACHED_PLUGINS = 50;
  private cleanupTimer?: NodeJS.Timeout;

  constructor(
    @InjectRepository(PluginConfig)
    private readonly configRepo: Repository<PluginConfig>,
    @InjectRepository(PluginSyncLog)
    private readonly syncLogRepo: Repository<PluginSyncLog>,
    private readonly pluginFactory: PluginFactory,
    private readonly configManager: ConfigManager,
    @Inject(forwardRef(() => AppointmentPluginSyncService))
    private readonly appointmentSyncService: AppointmentPluginSyncService,
  ) {
    this.startCacheCleanup();
  }

  async createAppointment(
    organizationId: string,
    appointment: AppointmentSyncDto,
    calendarId?: string,
  ): Promise<SyncResult[]> {
    const enabledConfigs = await this.configManager.getAllEnabledConfigs(
      organizationId,
      calendarId,
    );
    const results: SyncResult[] = [];

    for (const { pluginName, config } of enabledConfigs) {
      try {
        const plugin = await this.getPluginInstance(pluginName, config);
        const result = await plugin.createAppointment(appointment, config);
        results.push(result);

        await this.logOperation(organizationId, pluginName, 'create', result);
        await this.updateConfigStatus(organizationId, pluginName, result);

        if (result.success && result.externalId) {
          await this.appointmentSyncService.createSync({
            appointmentId: appointment.id,
            organizationId,
            pluginName,
            externalId: result.externalId,
            calendarId,
            metadata: result.metadata,
          });
        }
      } catch (error) {
        this.logger.error(
          `Failed to create appointment with plugin ${pluginName}: ${error.message}`,
        );
        results.push(SyncResult.failure([error.message], 'Create failed'));
        await this.updateConfigStatus(
          organizationId,
          pluginName,
          null,
          error.message,
        );
      }
    }

    return results;
  }

  async updateAppointment(
    organizationId: string,
    appointmentId: string,
    appointment: AppointmentSyncDto,
    calendarId?: string,
  ): Promise<SyncResult[]> {
    this.logger.debug(
      `[PluginManager] updateAppointment called - appointmentId: ${appointmentId}, organizationId: ${organizationId}, calendarId: ${calendarId}, confirmed: ${appointment.confirmed}, showAs: ${appointment.showAs}`,
    );

    const enabledConfigs = await this.configManager.getAllEnabledConfigs(
      organizationId,
      calendarId,
    );

    this.logger.debug(
      `[PluginManager] Found ${enabledConfigs.length} enabled plugin configs: ${enabledConfigs.map((c) => c.pluginName).join(', ')}`,
    );

    const results: SyncResult[] = [];

    for (const { pluginName, config } of enabledConfigs) {
      this.logger.debug(`[PluginManager] Processing plugin: ${pluginName}`);
      try {
        const plugin = await this.getPluginInstance(pluginName, config);
        this.logger.debug(
          `[PluginManager] Got plugin instance for ${pluginName}, calling updateAppointment`,
        );

        const externalId = await this.appointmentSyncService.getExternalId(
          appointmentId,
          pluginName,
          organizationId,
        );

        this.logger.debug(
          `[PluginManager] Retrieved external ID for ${pluginName}: ${externalId}`,
        );

        const appointmentWithExternalId = {
          ...appointment,
          externalId: externalId || undefined,
        };

        const result = await plugin.updateAppointment(
          appointmentId,
          appointmentWithExternalId,
          config,
        );

        this.logger.debug(
          `[PluginManager] Plugin ${pluginName} update result - success: ${result.success}, message: ${result.message}`,
        );

        results.push(result);

        await this.logOperation(organizationId, pluginName, 'update', result);

        if (result.success) {
          await this.appointmentSyncService.updateSync(
            appointmentId,
            pluginName,
            organizationId,
            {
              syncStatus: 'synced',
              metadata: result.metadata,
            },
          );
        } else {
          await this.appointmentSyncService.updateSync(
            appointmentId,
            pluginName,
            organizationId,
            {
              syncStatus: 'failed',
              metadata: { ...result.metadata, lastError: result.message },
            },
          );

          if (
            result.message?.includes('appointment not found') ||
            result.message?.includes('not found')
          ) {
            this.logger.warn(
              `[PluginManager] Appointment not found for ${pluginName} - may need sync record cleanup`,
            );
          }
        }
      } catch (error) {
        this.logger.error(
          `[PluginManager] Failed to update appointment ${appointmentId} with plugin ${pluginName}: ${error.message}`,
        );
        results.push(SyncResult.failure([error.message], 'Update failed'));

        try {
          await this.appointmentSyncService.updateSync(
            appointmentId,
            pluginName,
            organizationId,
            {
              syncStatus: 'failed',
              metadata: {
                lastError: error.message,
                errorAt: new Date().toISOString(),
              },
            },
          );
        } catch (syncError) {
          this.logger.error(
            `[PluginManager] Failed to update sync record: ${syncError.message}`,
          );
        }
      }
    }

    this.logger.debug(
      `[PluginManager] updateAppointment completed with ${results.length} results`,
    );

    return results;
  }

  async deleteAppointment(
    organizationId: string,
    appointmentId: string,
    calendarId?: string,
  ): Promise<SyncResult[]> {
    const enabledConfigs = await this.configManager.getAllEnabledConfigs(
      organizationId,
      calendarId,
    );
    const results: SyncResult[] = [];

    for (const { pluginName, config } of enabledConfigs) {
      try {
        const plugin = await this.getPluginInstance(pluginName, config);

        const externalId = await this.appointmentSyncService.getExternalId(
          appointmentId,
          pluginName,
          organizationId,
        );

        const result = await plugin.deleteAppointment(
          appointmentId,
          config,
          externalId || undefined,
        );
        results.push(result);

        await this.logOperation(organizationId, pluginName, 'delete', result);

        if (result.success) {
          await this.appointmentSyncService.deleteSyncRecord(
            appointmentId,
            pluginName,
            organizationId,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to delete appointment ${appointmentId} with plugin ${pluginName}: ${error.message}`,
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
    calendarId?: string,
  ): Promise<{ pluginName: string; appointments: AppointmentSyncDto[] }[]> {
    let enabledConfigs = await this.configManager.getAllEnabledConfigs(
      organizationId,
      calendarId,
    );

    if (pluginName) {
      enabledConfigs = enabledConfigs.filter(
        (c) => c.pluginName === pluginName,
      );
    }

    const results: {
      pluginName: string;
      appointments: AppointmentSyncDto[];
    }[] = [];

    for (const { pluginName: currentPluginName, config } of enabledConfigs) {
      try {
        const plugin = await this.getPluginInstance(currentPluginName, config);
        const fetchOptions = {
          includePrivate: false,
          userEmail: config.credentials?.username || config.credentials?.email,
        };

        const appointments = await plugin.fetchAppointments(
          fromDate,
          toDate,
          fetchOptions,
          config,
        );

        results.push({ pluginName: currentPluginName, appointments });
        await this.logOperation(
          organizationId,
          currentPluginName,
          'fetch',
          SyncResult.success(
            'Fetch successful',
            appointments.length.toString(),
          ),
        );
      } catch (error) {
        this.logger.error(
          `Failed to fetch appointments from plugin ${currentPluginName}: ${error.message}`,
        );
        await this.logOperation(
          organizationId,
          currentPluginName,
          'fetch',
          SyncResult.failure([error.message], 'Fetch failed'),
        );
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
    const enabledConfigs = await this.configManager.getAllEnabledConfigs(
      organizationId,
      calendarId,
    );

    const results: {
      pluginName: string;
      appointments: AppointmentSyncDto[];
    }[] = [];

    this.logger.debug(
      `Found ${enabledConfigs.length} enabled plugins for calendar ${calendarId}`,
    );

    for (const { pluginName, config } of enabledConfigs) {
      try {
        const plugin = await this.getPluginInstance(pluginName, config);
        const fetchOptions = {
          includePrivate: false,
          userEmail: config.credentials?.username || config.credentials?.email,
        };

        const appointments = await plugin.fetchAppointments(
          fromDate,
          toDate,
          fetchOptions,
          config,
        );

        results.push({ pluginName, appointments });
        this.logger.debug(
          `Plugin ${pluginName} returned ${appointments.length} appointments for calendar ${calendarId}`,
        );

        await this.logOperation(
          organizationId,
          pluginName,
          'fetch',
          SyncResult.success(
            'Calendar fetch successful',
            appointments.length.toString(),
          ),
        );
      } catch (error) {
        this.logger.error(
          `Failed to fetch appointments from plugin ${pluginName} for calendar ${calendarId}: ${error.message}`,
        );
        await this.logOperation(
          organizationId,
          pluginName,
          'fetch',
          SyncResult.failure([error.message], 'Calendar fetch failed'),
        );
      }
    }

    return results;
  }

  async checkAvailability(
    organizationId: string,
    fromDate: Date,
    toDate: Date,
    userEmail?: string,
  ): Promise<{ pluginName: string; availability: AvailabilitySlot[] }[]> {
    const enabledConfigs =
      await this.configManager.getAllEnabledConfigs(organizationId);
    const results: { pluginName: string; availability: AvailabilitySlot[] }[] =
      [];

    for (const { pluginName, config } of enabledConfigs) {
      try {
        const plugin = await this.getPluginInstance(pluginName, config);
        const availability = await plugin.checkAvailability(
          fromDate,
          toDate,
          userEmail,
          config,
        );
        results.push({ pluginName, availability });
      } catch (error) {
        this.logger.error(
          `Failed to check availability with plugin ${pluginName}: ${error.message}`,
        );
      }
    }

    return results;
  }

  async getPluginHealth(
    organizationId: string,
  ): Promise<{ pluginName: string; health: PluginHealthStatus }[]> {
    const enabledConfigs =
      await this.configManager.getAllEnabledConfigs(organizationId);
    const results: { pluginName: string; health: PluginHealthStatus }[] = [];

    for (const { pluginName, config } of enabledConfigs) {
      try {
        const plugin = await this.getPluginInstance(pluginName, config);
        const health = await plugin.getHealthStatus(config);
        results.push({ pluginName, health });

        await this.updateConfigHealthStatus(
          organizationId,
          pluginName,
          health.status,
        );
      } catch (error) {
        this.logger.error(
          `Failed to get health status for plugin ${pluginName}: ${error.message}`,
        );
        results.push({
          pluginName,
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

  private async getPluginInstance(
    pluginName: string,
    config: any,
  ): Promise<Plugin> {
    const cacheKey = `${config.organizationId}:${pluginName}${config.calendarId ? `:${config.calendarId}` : ''}`;

    const cached = this.pluginCache.get(cacheKey);
    if (cached) {
      cached.lastAccessed = new Date();
      cached.accessCount++;
      return cached.plugin;
    }

    if (this.pluginCache.size >= this.MAX_CACHED_PLUGINS) {
      await this.evictOldestPlugins();
    }

    const plugin = await this.pluginFactory.createPluginInstance(
      pluginName,
      config,
    );

    this.pluginCache.set(cacheKey, {
      plugin,
      lastAccessed: new Date(),
      accessCount: 1,
    });

    this.logger.debug(
      `Cached plugin ${pluginName} for org ${config.organizationId}${config.calendarId ? ` calendar ${config.calendarId}` : ''}`,
    );

    return plugin;
  }

  private async logOperation(
    organizationId: string,
    pluginName: string,
    operation: 'create' | 'update' | 'delete' | 'fetch',
    result: SyncResult,
  ): Promise<void> {
    const orgConfig = await this.configRepo.findOne({
      where: { organizationId, pluginName },
    });

    if (orgConfig) {
      const log = this.syncLogRepo.create({
        pluginConfigId: orgConfig.id,
        organizationId,
        appointmentId: result.externalId || 'batch-operation',
        externalId: result.externalId,
        operationType: operation,
        syncStatus: result.success ? 'success' : 'failure',
        message: result.message,
        errors: result.errors,
        warnings: result.warnings,
      });

      await this.syncLogRepo.save(log);
    }
  }

  private async updateConfigStatus(
    organizationId: string,
    pluginName: string,
    result: SyncResult | null,
    errorMessage?: string,
  ): Promise<void> {
    const config = await this.configRepo.findOne({
      where: { organizationId, pluginName },
    });

    if (config) {
      if (result?.success) {
        config.retryCount = 0;
        config.lastError = undefined;
        config.lastErrorAt = undefined;
      } else {
        config.retryCount++;
        config.lastError =
          errorMessage || result?.errors?.join('; ') || 'Unknown error';
        config.lastErrorAt = new Date();
      }
      await this.configRepo.save(config);
    }
  }

  private async updateConfigHealthStatus(
    organizationId: string,
    pluginName: string,
    status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown',
  ): Promise<void> {
    const config = await this.configRepo.findOne({
      where: { organizationId, pluginName },
    });

    if (config) {
      config.healthStatus = status;
      await this.configRepo.save(config);
    }
  }

  private startCacheCleanup(): void {
    this.cleanupTimer = setInterval(
      () => {
        void this.cleanupExpiredPlugins();
      },
      10 * 60 * 1000,
    ); // Every 10 min
  }

  private async cleanupExpiredPlugins(): Promise<void> {
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (const [key, cached] of this.pluginCache.entries()) {
      if (now - cached.lastAccessed.getTime() > this.CACHE_TTL) {
        expiredKeys.push(key);
      }
    }

    for (const key of expiredKeys) {
      const cached = this.pluginCache.get(key);
      if (cached) {
        try {
          await cached.plugin.teardown();
        } catch (error) {
          this.logger.error(
            `Failed to teardown expired plugin ${key}: ${error.message}`,
          );
        }
        this.pluginCache.delete(key);
      }
    }

    if (expiredKeys.length > 0) {
      this.logger.debug(`Cleaned up ${expiredKeys.length} expired plugins`);
    }
  }

  private async evictOldestPlugins(): Promise<void> {
    const entries = Array.from(this.pluginCache.entries()).sort((a, b) => {
      const timeDiff =
        a[1].lastAccessed.getTime() - b[1].lastAccessed.getTime();
      return timeDiff !== 0 ? timeDiff : a[1].accessCount - b[1].accessCount;
    });

    const toRemove = entries.slice(0, Math.ceil(this.pluginCache.size * 0.25));

    for (const [key, cached] of toRemove) {
      try {
        await cached.plugin.teardown();
      } catch (error) {
        this.logger.error(
          `Failed to teardown evicted plugin ${key}: ${error.message}`,
        );
      }
      this.pluginCache.delete(key);
    }

    this.logger.debug(`Evicted ${toRemove.length} least recently used plugins`);
  }

  async cleanup(): Promise<void> {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }

    for (const [key, cached] of this.pluginCache.entries()) {
      try {
        await cached.plugin.teardown();
      } catch (error) {
        this.logger.error(`Failed to teardown plugin ${key}: ${error.message}`);
      }
    }

    this.pluginCache.clear();
  }

  getCacheStats(): {
    totalCached: number;
    maxCapacity: number;
    averageAccessCount: number;
  } {
    const totalAccesses = Array.from(this.pluginCache.values()).reduce(
      (sum, cached) => sum + cached.accessCount,
      0,
    );

    return {
      totalCached: this.pluginCache.size,
      maxCapacity: this.MAX_CACHED_PLUGINS,
      averageAccessCount:
        this.pluginCache.size > 0 ? totalAccesses / this.pluginCache.size : 0,
    };
  }
}
