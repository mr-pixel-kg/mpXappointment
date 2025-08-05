import { Logger } from '@nestjs/common';
import {
  Plugin,
  PluginConfiguration,
  PluginConfigurationSchema,
  ValidationResult,
  PluginFeature,
  PluginType,
  AvailabilitySlot,
  FetchOptions,
  ConflictResolution,
} from '../../interfaces/plugin.interface';
import { AppointmentSyncDto } from '../../dto/appointment-sync.dto';
import { SyncResult } from '../../dto/sync-result.dto';
import {
  PluginHealthStatus,
  HealthDetail,
} from '../../dto/plugin-health-status.dto';
import { PluginMetrics } from '../../dto/plugin-metrics.dto';

import { KerioConnectionService } from './services/kerio-connection.service';
import { KerioAppointmentService } from './services/kerio-appointment.service';
import { KerioAvailabilityService } from './services/kerio-availability.service';
import { KerioConflictService } from './services/kerio-conflict.service';

import { KerioValidator } from './utils/kerio-validator';
import { PluginValidationUtil } from '../../utils/plugin-validation.util';

import { KerioConfig, KerioSettings } from './types/kerio.types';
import {
  KERIO_CONSTANTS,
  KERIO_ERROR_CODES,
  ORGANIZATION_CONFIGURATION_SCHEMA,
  CALENDAR_CONFIGURATION_SCHEMA,
} from './constants/kerio.constants';

export class KerioExchangePlugin implements Plugin {
  readonly name = KERIO_CONSTANTS.PLUGIN_NAME;
  readonly version = KERIO_CONSTANTS.PLUGIN_VERSION;
  readonly type = PluginType.CALENDAR;
  readonly supportedFeatures = [
    PluginFeature.CREATE_APPOINTMENT,
    PluginFeature.UPDATE_APPOINTMENT,
    PluginFeature.DELETE_APPOINTMENT,
    PluginFeature.FETCH_APPOINTMENTS,
    PluginFeature.CHECK_AVAILABILITY,
  ];

  private readonly logger = new Logger(KerioExchangePlugin.name);

  private connectionService: KerioConnectionService;
  private appointmentService: KerioAppointmentService;
  private availabilityService: KerioAvailabilityService;
  private conflictService: KerioConflictService;

  private config?: PluginConfiguration;
  private runtimeConfig?: KerioConfig;
  private settings?: KerioSettings;

  constructor() {
    this.connectionService = new KerioConnectionService();
    this.conflictService = new KerioConflictService(this.connectionService);
    this.appointmentService = new KerioAppointmentService(
      this.connectionService,
      this.conflictService,
    );
    this.availabilityService = new KerioAvailabilityService(
      this.connectionService,
      this.conflictService,
      this.appointmentService,
    );
  }

  async initialize(config: PluginConfiguration): Promise<void> {
    this.logger.log(
      `Initializing Kerio Exchange plugin v${this.version} for org ${config.organizationId}`,
    );

    try {
      this.config = config;

      const configValidation = KerioValidator.validateRuntimeConfig(config);
      if (!configValidation.isValid) {
        throw new Error(
          `${KERIO_ERROR_CODES.INVALID_CONFIGURATION}: ${configValidation.error}`,
        );
      }
      this.runtimeConfig = configValidation.config!;

      const settingsValidation = KerioValidator.validateSettings(
        config.settings,
      );
      if (!settingsValidation.isValid) {
        throw new Error(
          `${KERIO_ERROR_CODES.INVALID_CONFIGURATION}: ${settingsValidation.error}`,
        );
      }
      this.settings = settingsValidation.settings!;

      await this.connectionService.initialize(this.runtimeConfig);

      this.logger.log(
        `Successfully initialized Kerio Exchange plugin for org ${config.organizationId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to initialize Kerio Exchange plugin: ${error.message}`,
      );
      throw error;
    }
  }

  validateConfiguration(
    config: PluginConfiguration,
  ): Promise<ValidationResult> {
    const commonValidation =
      PluginValidationUtil.validatePluginConfiguration(config);
    if (!commonValidation.isValid) {
      return Promise.resolve(commonValidation);
    }

    const kerioValidation = KerioValidator.validateRuntimeConfig(config);
    if (!kerioValidation.isValid) {
      return Promise.resolve({
        isValid: false,
        errors: [kerioValidation.error || 'Unknown Kerio configuration error'],
        warnings: commonValidation.warnings,
      });
    }

    return Promise.resolve({
      isValid: true,
      errors: [],
      warnings: commonValidation.warnings,
    });
  }

  async createAppointment(
    appointment: AppointmentSyncDto,
    config?: PluginConfiguration,
  ): Promise<SyncResult> {
    this.ensureInitialized();

    try {
      const effectiveSettings = this.mergeSettings(config);
      return await this.appointmentService.createAppointment(
        appointment,
        effectiveSettings,
      );
    } catch (error) {
      this.logger.error(
        `Failed to sync appointment ${appointment.id}: ${error.message}`,
      );
      return SyncResult.failure([error.message], 'Sync operation failed');
    }
  }

  async updateAppointment(
    appointmentId: string,
    appointment: AppointmentSyncDto,
    config?: PluginConfiguration,
  ): Promise<SyncResult> {
    this.ensureInitialized();

    try {
      const effectiveSettings = this.mergeSettings(config);
      return await this.appointmentService.updateAppointment(
        appointmentId,
        appointment,
        effectiveSettings,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update appointment ${appointmentId}: ${error.message}`,
      );
      return SyncResult.failure([error.message], 'Update operation failed');
    }
  }

  async deleteAppointment(
    appointmentId: string,
    config?: PluginConfiguration,
  ): Promise<SyncResult> {
    this.ensureInitialized();

    try {
      const effectiveSettings = this.mergeSettings(config);
      return await this.appointmentService.deleteAppointment(
        appointmentId,
        effectiveSettings,
      );
    } catch (error) {
      this.logger.error(
        `Failed to delete appointment ${appointmentId}: ${error.message}`,
      );
      return SyncResult.failure([error.message], 'Delete operation failed');
    }
  }

  async fetchAppointments(
    fromDate: Date,
    toDate: Date,
    options?: FetchOptions,
    config?: PluginConfiguration,
  ): Promise<AppointmentSyncDto[]> {
    this.ensureInitialized();

    const dateValidation = PluginValidationUtil.validateDateRange(
      fromDate,
      toDate,
    );
    if (!dateValidation.isValid) {
      this.logger.error(
        `Invalid date range: ${dateValidation.errors.join(', ')}`,
      );
      throw new Error(
        `Invalid date range: ${dateValidation.errors.join(', ')}`,
      );
    }

    if (dateValidation.warnings.length > 0) {
      this.logger.warn(
        `Date range warnings: ${dateValidation.warnings.join(', ')}`,
      );
    }

    try {
      this.logger.debug(
        `fetchAppointments called with fromDate: ${fromDate.toISOString()}, toDate: ${toDate.toISOString()}, options: ${JSON.stringify(options)}`,
      );

      const effectiveSettings = this.mergeSettings(config);

      if (effectiveSettings.conflictResolution === ConflictResolution.IGNORE) {
        this.logger.log(
          `Conflict resolution is set to IGNORE - returning no appointments for slot blocking`,
        );
        return [];
      }

      const userEmail =
        options?.userEmail ||
        effectiveSettings.targetMailbox ||
        this.runtimeConfig!.username;
      const organizationId = this.config!.organizationId;

      this.logger.debug(
        `Using userEmail: ${userEmail}, organizationId: ${organizationId}, includePrivate: ${options?.includePrivate || false}, conflictResolution: ${effectiveSettings.conflictResolution}`,
      );

      const appointments = await this.appointmentService.fetchAppointments(
        fromDate,
        toDate,
        userEmail,
        organizationId,
        options?.includePrivate || false,
      );

      this.logger.debug(
        `fetchAppointments returning ${appointments.length} appointments (conflictResolution: ${effectiveSettings.conflictResolution})`,
      );

      return appointments;
    } catch (error) {
      this.logger.error(`Failed to fetch appointments: ${error.message}`);
      throw error;
    }
  }

  async checkAvailability(
    fromDate: Date,
    toDate: Date,
    userEmail?: string,
    config?: PluginConfiguration,
  ): Promise<AvailabilitySlot[]> {
    this.ensureInitialized();

    try {
      const effectiveSettings = this.mergeSettings(config);
      const targetEmail = userEmail || effectiveSettings.targetMailbox;

      return await this.availabilityService.checkAvailability(
        fromDate,
        toDate,
        {
          conflictResolution: effectiveSettings.conflictResolution,
          userEmail: targetEmail,
          includePrivate: false,
          includeTentative: true,
        },
      );
    } catch (error) {
      this.logger.error(`Failed to check availability: ${error.message}`);
      throw error;
    }
  }

  async getHealthStatus(): Promise<PluginHealthStatus> {
    const details: HealthDetail[] = [];
    let isHealthy = true;
    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    if (!this.connectionService.isInitialized()) {
      isHealthy = false;
      status = 'unhealthy';
      details.push({
        component: 'initialization',
        status: 'error',
        message: 'Plugin not initialized',
      });

      return {
        isHealthy,
        status,
        lastCheckedAt: new Date(),
        details,
        responseTime: 0,
        errorRate: 100,
      };
    }

    try {
      const startTime = Date.now();
      const connectionOk = await this.connectionService.testConnection();
      const responseTime = Date.now() - startTime;

      details.push({
        component: 'connection',
        status: connectionOk ? 'ok' : 'error',
        message: connectionOk ? 'Connection successful' : 'Connection failed',
        responseTime,
      });

      if (!connectionOk) {
        isHealthy = false;
        status = 'unhealthy';
      }
    } catch (error) {
      isHealthy = false;
      status = 'unhealthy';
      details.push({
        component: 'connection',
        status: 'error',
        message: 'Connection test failed',
        lastError: error.message,
        lastErrorAt: new Date(),
      });
    }

    const metrics = this.connectionService.getMetrics();
    const errorRate = metrics.errorRate;

    if (errorRate > 20) {
      status = 'unhealthy';
      isHealthy = false;
      details.push({
        component: 'error_rate',
        status: 'error',
        message: `High error rate: ${errorRate.toFixed(2)}%`,
      });
    } else if (errorRate > 10) {
      status = 'degraded';
      details.push({
        component: 'error_rate',
        status: 'warning',
        message: `Elevated error rate: ${errorRate.toFixed(2)}%`,
      });
    } else {
      details.push({
        component: 'error_rate',
        status: 'ok',
        message: `Error rate: ${errorRate.toFixed(2)}%`,
      });
    }

    return {
      isHealthy,
      status,
      lastCheckedAt: new Date(),
      details,
      responseTime: metrics.averageResponseTime,
      errorRate,
    };
  }

  getMetrics(config?: PluginConfiguration): Promise<PluginMetrics> {
    const effectiveSettings = config
      ? this.mergeSettings(config)
      : this.settings;
    const connectionMetrics = this.connectionService.isInitialized()
      ? this.connectionService.getMetrics()
      : {
          connectionAttempts: 0,
          connectionFailures: 0,
          operationCounts: {
            create: 0,
            update: 0,
            delete: 0,
            fetch: 0,
            availability: 0,
          },
          errorRate: 0,
          averageResponseTime: 0,
        };

    const totalOperations = Object.values(
      connectionMetrics.operationCounts,
    ).reduce((sum, count) => sum + count, 0);

    return Promise.resolve({
      pluginName: this.name,
      organizationId: this.config?.organizationId || '',
      totalSyncs: totalOperations,
      successfulSyncs: totalOperations - connectionMetrics.connectionFailures,
      failedSyncs: connectionMetrics.connectionFailures,
      averageResponseTime: connectionMetrics.averageResponseTime,
      lastSyncAt: connectionMetrics.lastConnectionAt,
      errorRate: connectionMetrics.errorRate,
      uptime:
        totalOperations > 0
          ? ((totalOperations - connectionMetrics.connectionFailures) /
              totalOperations) *
            100
          : 100,
      operationsCount: { ...connectionMetrics.operationCounts },
      customMetrics: {
        targetMailbox: effectiveSettings?.targetMailbox,
      },
    });
  }

  async testConnection(config?: PluginConfiguration): Promise<boolean> {
    if (!this.connectionService.isInitialized()) {
      return false;
    }

    try {
      const effectiveSettings = config
        ? this.mergeSettings(config)
        : this.settings;
      if (config && effectiveSettings?.targetMailbox) {
        this.logger.debug(
          `Testing connection with custom mailbox: ${effectiveSettings.targetMailbox}`,
        );
      }
      return await this.connectionService.testConnection();
    } catch (error) {
      this.logger.error(`Connection test failed: ${error.message}`);
      return false;
    }
  }

  async teardown(): Promise<void> {
    this.logger.log(
      `Tearing down Kerio Exchange plugin for org ${this.config?.organizationId}`,
    );

    if (this.connectionService) {
      await this.connectionService.cleanup();
    }

    this.config = undefined;
    this.runtimeConfig = undefined;
    this.settings = undefined;
  }

  getOrganizationConfigurationSchema(): PluginConfigurationSchema {
    return ORGANIZATION_CONFIGURATION_SCHEMA;
  }

  getCalendarConfigurationSchema(): PluginConfigurationSchema {
    return CALENDAR_CONFIGURATION_SCHEMA;
  }

  private ensureInitialized(): void {
    if (
      !this.connectionService.isInitialized() ||
      !this.config ||
      !this.runtimeConfig ||
      !this.settings
    ) {
      throw new Error('Plugin not initialized. Call initialize() first.');
    }
  }

  private mergeSettings(config?: PluginConfiguration): KerioSettings {
    if (!config) {
      return this.settings!;
    }

    return {
      ...this.settings!,
      ...config.settings,
      targetMailbox:
        config.settings.targetMailbox || this.settings!.targetMailbox,
    };
  }
}
