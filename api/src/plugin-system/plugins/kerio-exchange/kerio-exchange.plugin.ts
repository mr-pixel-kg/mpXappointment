import { Injectable, Inject } from '@nestjs/common';
import {
  Plugin,
  PluginContext,
  PluginScope,
  PluginEventType,
  PluginConfigurationSchema,
  PluginDecorator,
  OnPluginEvent,
  ExternalAppointment,
  PluginDataType,
  ProvideData,
} from '../../index';
import { ExchangeConnectionService } from './services/exchange-connection.service';
import { ExchangeConflictService } from './services/exchange-conflict.service';
import { ExchangeAppointmentService } from './services/exchange-appointment.service';
import { ExchangeAvailabilityService } from './services/exchange-availability.service';
import { ExchangeValidator } from './utils/exchange-validator.util';
import { KerioExchangeResolvedConfig } from './types/config.types';
import { KERIO_CONSTANTS, STORAGE_KEYS } from './constants/kerio.constants';
import { AppointmentPluginSyncService } from '@/modules/appointments/services/appointment-plugin-sync.service';

@Injectable()
@PluginDecorator({
  id: KERIO_CONSTANTS.PLUGIN_ID,
  name: KERIO_CONSTANTS.PLUGIN_NAME,
  version: KERIO_CONSTANTS.PLUGIN_VERSION,
  description: KERIO_CONSTANTS.PLUGIN_DESCRIPTION,
  author: KERIO_CONSTANTS.PLUGIN_AUTHOR,
  tags: ['calendar', 'sync', 'exchange', 'kerio', 'ews'],
  beta: false,
  features: [
    'Bi-directional calendar synchronization with Kerio Connect Exchange',
    'Real-time appointment updates with automatic conflict detection',
    'Automatic attendee management and meeting invitation handling',
    'Calendar availability checking with external appointment integration',
    'Configurable conflict resolution strategies (ignore or error)',
    'Built-in health monitoring and connection diagnostics',
    'Retry mechanism with configurable timeout and retry limits',
    'Secure credential handling with sensitive data protection',
  ],
})
export class KerioExchangePlugin implements Plugin {
  private connectionService?: ExchangeConnectionService;
  private conflictService?: ExchangeConflictService;
  private appointmentService?: ExchangeAppointmentService;
  private availabilityService?: ExchangeAvailabilityService;

  constructor(
    @Inject(AppointmentPluginSyncService)
    private readonly syncService: AppointmentPluginSyncService,
  ) {}

  configSchema: PluginConfigurationSchema = {
    shared: {
      schema: {
        username: {
          type: 'string',
          description: 'Exchange username or email address',
          sensitive: false,
          required: true,
        },
        password: {
          type: 'string',
          description: 'Exchange account password',
          sensitive: true,
          required: true,
        },
        serverUrl: {
          type: 'string',
          description: 'Exchange Web Services (EWS) endpoint URL',
          sensitive: false,
          pattern: '^https?://.+',
          required: true,
        },
        timeout: {
          type: 'number',
          description: 'Connection timeout in milliseconds',
          default: KERIO_CONSTANTS.DEFAULT_TIMEOUT,
          minimum: 5000,
          maximum: 120000,
          required: false,
        },
        maxRetries: {
          type: 'number',
          description: 'Maximum number of retry attempts',
          default: KERIO_CONSTANTS.DEFAULT_MAX_RETRIES,
          minimum: 0,
          maximum: 10,
          required: false,
        },
        customUserAgent: {
          type: 'string',
          description: 'Custom User-Agent header for EWS requests',
          sensitive: false,
          required: false,
        },
      },
    },
    scopes: {
      calendar: {
        targetMailbox: {
          type: 'string',
          description: 'Target mailbox email address for this calendar',
          sensitive: false,
          required: true,
        },
        conflictResolution: {
          type: 'string',
          description: 'How to handle appointment conflicts',
          default: 'error',
          enum: ['ignore', 'error'],
          required: false,
        },
      },
    },
  };

  async onActivate(context: PluginContext): Promise<void> {
    context.logger.info('Kerio Exchange plugin activating', {
      organizationId: context.organizationId,
      calendarId: context.calendarId,
      scope: context.scope,
    });

    const config = this.resolveConfig(context.config);

    try {
      this.connectionService = new ExchangeConnectionService(context.logger);
      await this.connectionService.initialize(config);

      this.conflictService = new ExchangeConflictService(
        this.connectionService,
        context.logger,
      );

      this.appointmentService = new ExchangeAppointmentService(
        this.connectionService,
        this.conflictService,
        context.logger,
        context.storage,
      );

      this.availabilityService = new ExchangeAvailabilityService(
        this.connectionService,
        this.conflictService,
        context.logger,
      );

      await context.storage.set(
        STORAGE_KEYS.CONNECTION_STATUS,
        'connected',
        KERIO_CONSTANTS.CACHE_TTL,
      );
      await context.storage.set('activatedAt', new Date().toISOString());

      context.logger.info('Kerio Exchange plugin activated successfully', {
        serverUrl: config.serverUrl,
        targetMailbox: config.targetMailbox,
      });

      context.eventBus.emit('plugin.activated', {
        timestamp: new Date(),
        scope: context.scope,
      });
    } catch (error) {
      context.logger.error('Failed to activate Kerio Exchange plugin', error);
      throw error;
    }
  }

  async onDeactivate(context: PluginContext): Promise<void> {
    context.logger.info('Kerio Exchange plugin deactivating', {
      organizationId: context.organizationId,
      calendarId: context.calendarId,
    });

    try {
      if (this.connectionService) {
        await this.connectionService.cleanup();
      }

      await context.storage.set(STORAGE_KEYS.CONNECTION_STATUS, 'disconnected');

      const stats = {
        activatedAt: await context.storage.get<string>('activatedAt'),
        deactivatedAt: new Date().toISOString(),
      };

      context.logger.info('Kerio Exchange plugin deactivated', stats);

      context.eventBus.emit('plugin.deactivated', {
        timestamp: new Date(),
        scope: context.scope,
      });
    } catch (error) {
      context.logger.error('Error during deactivation', error);
    } finally {
      this.connectionService = undefined;
      this.conflictService = undefined;
      this.appointmentService = undefined;
      this.availabilityService = undefined;
    }
  }

  async onConfigUpdate(
    context: PluginContext,
    oldConfig: Record<string, any>,
  ): Promise<void> {
    context.logger.info('Kerio Exchange plugin configuration updating', {
      organizationId: context.organizationId,
      calendarId: context.calendarId,
    });

    const newConfig = this.resolveConfig(context.config);

    const credentialsChanged =
      oldConfig.username !== newConfig.username ||
      oldConfig.password !== newConfig.password ||
      oldConfig.serverUrl !== newConfig.serverUrl;

    if (credentialsChanged) {
      context.logger.warn('Credentials changed, reinitializing connection');

      if (this.connectionService) {
        await this.connectionService.cleanup();
      }

      this.connectionService = new ExchangeConnectionService(context.logger);
      await this.connectionService.initialize(newConfig);

      this.conflictService = new ExchangeConflictService(
        this.connectionService,
        context.logger,
      );

      this.appointmentService = new ExchangeAppointmentService(
        this.connectionService,
        this.conflictService,
        context.logger,
        context.storage,
      );

      this.availabilityService = new ExchangeAvailabilityService(
        this.connectionService,
        this.conflictService,
        context.logger,
      );
    }

    await context.storage.set('lastConfigUpdate', new Date().toISOString());

    context.logger.info('Configuration updated successfully');

    context.eventBus.emit('config.updated', {
      timestamp: new Date(),
      credentialsChanged,
    });
  }

  @OnPluginEvent(PluginEventType.APPOINTMENT_CREATED)
  async handleAppointmentCreated(data: any, context: PluginContext) {
    if (context.scope !== PluginScope.CALENDAR) {
      context.logger.debug(
        'Skipping appointment event - organization scope only provides base config',
      );
      return;
    }

    context.logger.info('Appointment created event received', {
      appointmentId: data.id,
      title: data.title,
    });

    if (!this.appointmentService) {
      context.logger.error('Appointment service not initialized');
      return;
    }

    const syncService = this.syncService || context.syncService;
    if (!syncService) {
      context.logger.error('Sync service not available');
      return;
    }

    try {
      const config = this.resolveConfig(context.config);

      const result = await this.appointmentService.createAppointment(
        {
          id: data.id,
          title: data.title,
          startTime: new Date(data.startTime),
          endTime: new Date(data.endTime),
          location: data.location,
          confirmed: data.confirmed,
          organizationId: context.organizationId,
          attendees: data.attendees,
          phone: data.phone,
          notes: data.notes,
          appointmentType: data.appointmentType,
          firstName: data.firstName,
          lastName: data.lastName,
        },
        config.targetMailbox,
        config.conflictResolution,
      );

      if (result.success && result.exchangeId) {
        await syncService.createSync({
          appointmentId: data.id,
          organizationId: context.organizationId || '',
          pluginName: KERIO_CONSTANTS.PLUGIN_ID,
          externalId: result.exchangeId,
          calendarId: context.calendarId,
          metadata: {
            changeKey: result.changeKey,
            syncedAt: new Date().toISOString(),
          },
        });

        context.logger.info('Appointment synced to Exchange successfully', {
          appointmentId: data.id,
          exchangeId: result.exchangeId,
        });

        context.eventBus.emit('appointment.synced', {
          appointmentId: data.id,
          exchangeId: result.exchangeId,
          action: 'created',
        });
      } else {
        context.logger.warn('Failed to sync appointment to Exchange', {
          appointmentId: data.id,
          errors: result.errors,
        });

        if (context.organizationId) {
          await syncService.markSyncRecordFailed(
            data.id,
            KERIO_CONSTANTS.PLUGIN_ID,
            context.organizationId,
            result.message || 'Sync failed',
          );
        }
      }
    } catch (error) {
      context.logger.error('Error handling appointment created event', error, {
        appointmentId: data.id,
      });

      const errorCount =
        (await context.storage.get<number>(STORAGE_KEYS.ERROR_COUNT)) || 0;
      await context.storage.set(STORAGE_KEYS.ERROR_COUNT, errorCount + 1);

      if (context.organizationId) {
        await syncService.markSyncRecordFailed(
          data.id,
          KERIO_CONSTANTS.PLUGIN_ID,
          context.organizationId,
          error.message,
        );
      }
    }
  }

  @OnPluginEvent(PluginEventType.APPOINTMENT_UPDATED)
  async handleAppointmentUpdated(data: any, context: PluginContext) {
    context.logger.info('Appointment updated event received', {
      appointmentId: data.id,
      title: data.title,
    });

    if (!this.appointmentService) {
      context.logger.error('Appointment service not initialized');
      return;
    }

    const syncService = this.syncService || context.syncService;
    if (!syncService) {
      context.logger.error('Sync service not available');
      return;
    }

    try {
      const config = this.resolveConfig(context.config);

      const result = await this.appointmentService.updateAppointment(
        data.id,
        {
          title: data.title,
          startTime: new Date(data.startTime),
          endTime: new Date(data.endTime),
          location: data.location,
          confirmed: data.confirmed,
          externalId: data.externalId,
          organizationId: context.organizationId,
          attendees: data.attendees,
          phone: data.phone,
          notes: data.notes,
          appointmentType: data.appointmentType,
          firstName: data.firstName,
          lastName: data.lastName,
        },
        config.targetMailbox,
        config.conflictResolution,
      );

      if (result.success && result.exchangeId) {
        if (context.organizationId) {
          await syncService.updateSync(
            data.id,
            KERIO_CONSTANTS.PLUGIN_ID,
            context.organizationId,
            {
              externalId: result.exchangeId,
              syncStatus: 'synced',
              metadata: {
                changeKey: result.changeKey,
                syncedAt: new Date().toISOString(),
              },
            },
          );
        }

        context.logger.info('Appointment updated in Exchange successfully', {
          appointmentId: data.id,
          exchangeId: result.exchangeId,
        });

        context.eventBus.emit('appointment.synced', {
          appointmentId: data.id,
          exchangeId: result.exchangeId,
          action: 'updated',
        });
      } else {
        context.logger.warn('Failed to update appointment in Exchange', {
          appointmentId: data.id,
          errors: result.errors,
        });

        if (context.organizationId) {
          await syncService.markSyncRecordFailed(
            data.id,
            KERIO_CONSTANTS.PLUGIN_ID,
            context.organizationId,
            result.message || 'Update failed',
          );
        }
      }
    } catch (error) {
      context.logger.error('Error handling appointment updated event', error, {
        appointmentId: data.id,
      });

      const errorCount =
        (await context.storage.get<number>(STORAGE_KEYS.ERROR_COUNT)) || 0;
      await context.storage.set(STORAGE_KEYS.ERROR_COUNT, errorCount + 1);

      if (context.organizationId) {
        await syncService.markSyncRecordFailed(
          data.id,
          KERIO_CONSTANTS.PLUGIN_ID,
          context.organizationId,
          error.message,
        );
      }
    }
  }

  @OnPluginEvent(PluginEventType.APPOINTMENT_DELETED)
  async handleAppointmentDeleted(data: any, context: PluginContext) {
    context.logger.info('Appointment deleted event received', {
      appointmentId: data.id,
    });

    if (!this.appointmentService) {
      context.logger.error('Appointment service not initialized');
      return;
    }

    const syncService = this.syncService || context.syncService;
    if (!syncService) {
      context.logger.error('Sync service not available');
      return;
    }

    try {
      const config = this.resolveConfig(context.config);

      if (!data.externalId) {
        context.logger.warn(
          'No external ID provided, cannot delete from Exchange',
          {
            appointmentId: data.id,
          },
        );
        return;
      }

      const result = await this.appointmentService.deleteAppointment(
        data.id,
        data.externalId,
        config.targetMailbox,
      );

      if (result.success) {
        if (context.organizationId) {
          await syncService.deleteSyncRecord(
            data.id,
            KERIO_CONSTANTS.PLUGIN_ID,
            context.organizationId,
          );
        }

        context.logger.info('Appointment deleted from Exchange successfully', {
          appointmentId: data.id,
        });

        context.eventBus.emit('appointment.synced', {
          appointmentId: data.id,
          action: 'deleted',
        });
      } else {
        context.logger.warn('Failed to delete appointment from Exchange', {
          appointmentId: data.id,
          errors: result.errors,
        });

        if (context.organizationId) {
          await syncService.markSyncRecordFailed(
            data.id,
            KERIO_CONSTANTS.PLUGIN_ID,
            context.organizationId,
            result.message || 'Delete failed',
          );
        }
      }
    } catch (error) {
      context.logger.error('Error handling appointment deleted event', error, {
        appointmentId: data.id,
      });

      const errorCount =
        (await context.storage.get<number>(STORAGE_KEYS.ERROR_COUNT)) || 0;
      await context.storage.set(STORAGE_KEYS.ERROR_COUNT, errorCount + 1);

      if (context.organizationId) {
        await syncService.markSyncRecordFailed(
          data.id,
          KERIO_CONSTANTS.PLUGIN_ID,
          context.organizationId,
          error.message,
        );
      }
    }
  }

  async healthCheck(
    context: PluginContext,
  ): Promise<{ healthy: boolean; message?: string }> {
    try {
      if (!this.connectionService) {
        return {
          healthy: false,
          message: 'Connection service not initialized',
        };
      }

      const connectionOk = await this.connectionService.testConnection();

      if (!connectionOk) {
        return {
          healthy: false,
          message: 'Exchange connection test failed',
        };
      }

      const metrics = this.connectionService.getMetrics();

      if (metrics.errorRate > 20) {
        return {
          healthy: false,
          message: `High error rate: ${metrics.errorRate.toFixed(2)}%`,
        };
      }

      context.logger.debug('Health check passed');

      return {
        healthy: true,
        message: 'All systems operational',
      };
    } catch (error) {
      context.logger.error('Health check failed', error);
      return {
        healthy: false,
        message: `Health check error: ${error.message}`,
      };
    }
  }

  validateSharedConfig(
    config: Record<string, any>,
  ): Promise<{ valid: boolean; errors?: string[] }> {
    return Promise.resolve(ExchangeValidator.validateBaseConfig(config));
  }

  validateCalendarConfig(
    config: Record<string, any>,
  ): Promise<{ valid: boolean; errors?: string[] }> {
    return Promise.resolve(ExchangeValidator.validateScopedConfig(config));
  }

  async checkRequirements(
    _context: PluginContext,
  ): Promise<{ met: boolean; missing?: string[] }> {
    return Promise.resolve({
      met: true,
      missing: undefined,
    });
  }

  @ProvideData(PluginDataType.APPOINTMENTS)
  async getExternalAppointments(
    fromDate: Date,
    toDate: Date,
    context: PluginContext,
  ): Promise<ExternalAppointment[]> {
    context.logger.debug('Fetching external appointments from Exchange', {
      fromDate: fromDate.toISOString(),
      toDate: toDate.toISOString(),
      calendarId: context.calendarId,
      organizationId: context.organizationId,
    });

    try {
      const config = this.resolveConfig(context.config);

      if (config.conflictResolution === 'ignore') {
        context.logger.debug(
          'Conflict resolution set to "ignore" - not fetching external appointments',
        );
        return [];
      }

      await this.ensureServicesInitialized(context);

      if (!this.availabilityService) {
        context.logger.warn(
          'Availability service could not be initialized, cannot fetch external appointments',
        );
        return [];
      }

      const availabilitySlots =
        await this.availabilityService.checkAvailability(
          fromDate,
          toDate,
          config.targetMailbox,
          false,
          true,
        );

      const externalAppointments: ExternalAppointment[] = availabilitySlots
        .filter(
          (slot) =>
            slot.status === 'busy' ||
            slot.status === 'tentative' ||
            slot.status === 'out-of-office',
        )
        .map((slot) => ({
          externalId: `exchange_${config.targetMailbox}_${slot.start.getTime()}`,
          start: slot.start,
          end: slot.end,
          subject: slot.subject,
          metadata: {
            status: slot.status,
            mailbox: config.targetMailbox,
          },
        }));

      context.logger.debug(
        `Found ${externalAppointments.length} blocking appointments from Exchange`,
      );

      return externalAppointments;
    } catch (error) {
      context.logger.error(
        'Failed to fetch external appointments from Exchange',
        error,
      );
      return [];
    }
  }

  private async ensureServicesInitialized(
    context: PluginContext,
  ): Promise<void> {
    if (
      this.connectionService &&
      this.conflictService &&
      this.appointmentService &&
      this.availabilityService
    ) {
      return;
    }

    context.logger.debug('Initializing Exchange services on-demand');

    const config = this.resolveConfig(context.config);

    this.connectionService = new ExchangeConnectionService(context.logger);
    await this.connectionService.initialize(config);

    this.conflictService = new ExchangeConflictService(
      this.connectionService,
      context.logger,
    );

    this.appointmentService = new ExchangeAppointmentService(
      this.connectionService,
      this.conflictService,
      context.logger,
      context.storage,
    );

    this.availabilityService = new ExchangeAvailabilityService(
      this.connectionService,
      this.conflictService,
      context.logger,
    );

    context.logger.debug('Exchange services initialized successfully');
  }

  private resolveConfig(
    config: Record<string, any>,
  ): KerioExchangeResolvedConfig {
    return {
      username: config.username,
      password: config.password,
      serverUrl: ExchangeValidator.normalizeServerUrl(config.serverUrl),
      timeout: config.timeout || KERIO_CONSTANTS.DEFAULT_TIMEOUT,
      maxRetries: config.maxRetries || KERIO_CONSTANTS.DEFAULT_MAX_RETRIES,
      customUserAgent: config.customUserAgent,
      targetMailbox: config.targetMailbox || config.username,
      conflictResolution: config.conflictResolution || 'error',
    };
  }
}
