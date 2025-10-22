import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PluginRegistrationEntity } from '../entities/plugin-registration.entity';
import { PluginActivationEntity } from '../entities/plugin-activation.entity';
import {
  PluginHealthCheck,
  HealthCheckStatus,
} from '../entities/plugin-health-check.entity';
import { PluginScope } from '../interfaces/plugin.interface';
import { PluginRegistryService } from './plugin-registry.service';
import { PluginStorageService } from './plugin-storage.service';
import { PluginConfigService } from './plugin-config.service';

@Injectable()
export class PluginActivationService {
  constructor(
    @InjectPinoLogger(PluginActivationService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(PluginRegistrationEntity)
    private readonly registrationRepo: Repository<PluginRegistrationEntity>,
    @InjectRepository(PluginActivationEntity)
    private readonly activationRepo: Repository<PluginActivationEntity>,
    @InjectRepository(PluginHealthCheck)
    private readonly healthCheckRepo: Repository<PluginHealthCheck>,
    private readonly registryService: PluginRegistryService,
    private readonly storageService: PluginStorageService,
    private readonly configService: PluginConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async registerPlugin(
    pluginId: string,
    organizationId: string,
    sharedConfig?: Record<string, any>,
  ): Promise<string> {
    try {
      const plugin = this.registryService.getPlugin(pluginId);
      if (!plugin) {
        throw new NotFoundException(`Plugin ${pluginId} not found`);
      }

      const existing = await this.registrationRepo.findOne({
        where: { pluginId, organization: { id: organizationId } },
      });

      if (existing) {
        throw new BadRequestException(
          `Plugin ${pluginId} is already registered for organization ${organizationId}`,
        );
      }

      if (sharedConfig && plugin.instance.validateSharedConfig) {
        const validation =
          await plugin.instance.validateSharedConfig(sharedConfig);
        if (!validation.valid) {
          throw new BadRequestException(
            `Invalid shared config: ${validation.errors?.join(', ')}`,
          );
        }
      }

      const encryptedSharedConfig = plugin.instance.configSchema?.shared
        ? this.configService.encryptConfig(
            sharedConfig || {},
            plugin.instance.configSchema.shared.schema,
          )
        : sharedConfig || {};

      const registration = this.registrationRepo.create({
        pluginId,
        organization: { id: organizationId } as any,
        sharedConfig: encryptedSharedConfig,
      });

      const saved = await this.registrationRepo.save(registration);

      this.eventEmitter.emit('plugin.registered', {
        pluginId,
        organizationId,
        registrationId: saved.id,
      });

      this.logger.info(
        `Registered plugin ${pluginId} for organization ${organizationId}`,
      );

      return saved.id;
    } catch (error) {
      this.logger.error(`Failed to register plugin ${pluginId}`, error.stack);
      throw error;
    }
  }

  async updateRegistration(
    pluginId: string,
    organizationId: string,
    sharedConfig: Record<string, any>,
  ): Promise<void> {
    try {
      const registration = await this.registrationRepo.findOne({
        where: { pluginId, organization: { id: organizationId } },
      });

      if (!registration) {
        throw new NotFoundException(
          `Plugin ${pluginId} is not registered for organization ${organizationId}`,
        );
      }

      const plugin = this.registryService.getPlugin(pluginId);
      if (!plugin) {
        throw new NotFoundException(`Plugin ${pluginId} not found in registry`);
      }

      if (plugin.instance.validateSharedConfig) {
        const validation =
          await plugin.instance.validateSharedConfig(sharedConfig);
        if (!validation.valid) {
          throw new BadRequestException(
            `Invalid shared config: ${validation.errors?.join(', ')}`,
          );
        }
      }

      const encryptedSharedConfig = plugin.instance.configSchema?.shared
        ? this.configService.encryptConfig(
            sharedConfig,
            plugin.instance.configSchema.shared.schema,
          )
        : sharedConfig;

      registration.sharedConfig = encryptedSharedConfig;
      await this.registrationRepo.save(registration);

      this.eventEmitter.emit('plugin.registration_updated', {
        pluginId,
        organizationId,
        registrationId: registration.id,
      });

      this.logger.info(
        `Updated registration for plugin ${pluginId} in org ${organizationId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update registration for plugin ${pluginId}`,
        error.stack,
      );
      throw error;
    }
  }

  async unregisterPlugin(
    pluginId: string,
    organizationId: string,
  ): Promise<void> {
    try {
      const registration = await this.registrationRepo.findOne({
        where: { pluginId, organization: { id: organizationId } },
        relations: ['organization'],
      });

      if (!registration) {
        throw new NotFoundException(
          `Plugin ${pluginId} is not registered for organization ${organizationId}`,
        );
      }

      const activations = await this.activationRepo.find({
        where: { pluginId, organization: { id: organizationId } },
        relations: ['calendar'],
      });

      for (const activation of activations) {
        await this.deactivatePlugin(
          pluginId,
          organizationId,
          activation.calendar?.id,
        );
      }

      await this.registrationRepo.remove(registration);

      this.eventEmitter.emit('plugin.unregistered', {
        pluginId,
        organizationId,
        registrationId: registration.id,
      });

      this.logger.info(
        `Unregistered plugin ${pluginId} from organization ${organizationId}`,
      );
    } catch (error) {
      this.logger.error(`Failed to unregister plugin ${pluginId}`, error.stack);
      throw error;
    }
  }

  async activatePlugin(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
    scopeConfig?: Record<string, any>,
    sharedOverrides?: Record<string, any>,
  ): Promise<string> {
    try {
      const registration = await this.registrationRepo.findOne({
        where: { pluginId, organization: { id: organizationId } },
      });

      if (!registration) {
        throw new BadRequestException(
          `Plugin ${pluginId} must be registered before activation. Call registerPlugin() first.`,
        );
      }

      const plugin = this.registryService.getPlugin(pluginId);
      if (!plugin) {
        throw new NotFoundException(`Plugin ${pluginId} not found`);
      }

      const scope = calendarId
        ? PluginScope.CALENDAR
        : PluginScope.ORGANIZATION;

      const whereClause: any = {
        pluginId,
        organization: { id: organizationId },
      };

      if (calendarId) {
        whereClause.calendar = { id: calendarId };
      } else {
        whereClause.calendar = IsNull();
      }

      const existing = await this.activationRepo.findOne({
        where: whereClause,
      });

      if (existing) {
        throw new BadRequestException(
          `Plugin ${pluginId} is already activated at this scope`,
        );
      }

      if (scopeConfig && Object.keys(scopeConfig).length > 0) {
        if (
          scope === PluginScope.ORGANIZATION &&
          plugin.instance.validateOrganizationConfig
        ) {
          const validation =
            await plugin.instance.validateOrganizationConfig(scopeConfig);
          if (!validation.valid) {
            throw new BadRequestException(
              `Invalid organization config: ${validation.errors?.join(', ')}`,
            );
          }
        } else if (
          scope === PluginScope.CALENDAR &&
          plugin.instance.validateCalendarConfig
        ) {
          const validation =
            await plugin.instance.validateCalendarConfig(scopeConfig);
          if (!validation.valid) {
            throw new BadRequestException(
              `Invalid calendar config: ${validation.errors?.join(', ')}`,
            );
          }
        }
      }

      if (
        sharedOverrides &&
        Object.keys(sharedOverrides).length > 0 &&
        plugin.instance.validateSharedConfig
      ) {
        const validation =
          await plugin.instance.validateSharedConfig(sharedOverrides);
        if (!validation.valid) {
          throw new BadRequestException(
            `Invalid shared overrides: ${validation.errors?.join(', ')}`,
          );
        }
      }

      let encryptedScopeConfig = scopeConfig || {};
      let encryptedSharedOverrides = sharedOverrides || {};

      if (plugin.instance.configSchema) {
        if (
          scope === PluginScope.ORGANIZATION &&
          plugin.instance.configSchema.scopes?.organization
        ) {
          encryptedScopeConfig = this.configService.encryptConfig(
            scopeConfig || {},
            plugin.instance.configSchema.scopes.organization,
          );
        } else if (
          scope === PluginScope.CALENDAR &&
          plugin.instance.configSchema.scopes?.calendar
        ) {
          encryptedScopeConfig = this.configService.encryptConfig(
            scopeConfig || {},
            plugin.instance.configSchema.scopes.calendar,
          );
        }

        if (plugin.instance.configSchema.shared) {
          encryptedSharedOverrides = this.configService.encryptConfig(
            sharedOverrides || {},
            plugin.instance.configSchema.shared.schema,
          );
        }
      }

      const activation = this.activationRepo.create({
        registration: { id: registration.id } as any,
        pluginId,
        organization: { id: organizationId } as any,
        calendar: calendarId ? ({ id: calendarId } as any) : undefined,
        scope,
        scopeConfig: encryptedScopeConfig,
        sharedOverrides: encryptedSharedOverrides,
        enabled: true,
      });

      const saved = await this.activationRepo.save(activation);

      this.eventEmitter.emit('plugin.activated', {
        pluginId,
        organizationId,
        calendarId,
        activationId: saved.id,
        scope,
      });

      this.logger.info(
        `Activated plugin ${pluginId} at ${scope} scope (org: ${organizationId}${calendarId ? `, cal: ${calendarId}` : ''})`,
      );

      return saved.id;
    } catch (error) {
      this.logger.error(`Failed to activate plugin ${pluginId}`, error.stack);
      throw error;
    }
  }

  async deactivatePlugin(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ): Promise<void> {
    try {
      const whereClause: any = {
        pluginId,
        organization: { id: organizationId },
      };

      if (calendarId) {
        whereClause.calendar = { id: calendarId };
      } else {
        whereClause.calendar = IsNull();
      }

      const activation = await this.activationRepo.findOne({
        where: whereClause,
      });

      if (!activation) {
        throw new NotFoundException(
          `Plugin ${pluginId} is not activated at this scope`,
        );
      }

      const storage = this.storageService.getPluginStorage(
        pluginId,
        organizationId,
        calendarId,
      );
      await storage.clear();

      await this.activationRepo.remove(activation);

      this.eventEmitter.emit('plugin.deactivated', {
        pluginId,
        organizationId,
        calendarId,
        activationId: activation.id,
      });

      this.logger.info(
        `Deactivated plugin ${pluginId} at ${activation.scope} scope`,
      );
    } catch (error) {
      this.logger.error(`Failed to deactivate plugin ${pluginId}`, error.stack);
      throw error;
    }
  }

  async updateActivationConfig(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
    scopeConfig?: Record<string, any>,
    sharedOverrides?: Record<string, any>,
  ): Promise<void> {
    try {
      const whereClause: any = {
        pluginId,
        organization: { id: organizationId },
      };

      if (calendarId) {
        whereClause.calendar = { id: calendarId };
      } else {
        whereClause.calendar = IsNull();
      }

      const activation = await this.activationRepo.findOne({
        where: whereClause,
      });

      if (!activation) {
        throw new NotFoundException(
          `Plugin ${pluginId} is not activated at this scope`,
        );
      }

      const plugin = this.registryService.getPlugin(pluginId);
      if (!plugin) {
        throw new NotFoundException(`Plugin ${pluginId} not found`);
      }

      if (scopeConfig && Object.keys(scopeConfig).length > 0) {
        if (
          activation.scope === PluginScope.ORGANIZATION &&
          plugin.instance.validateOrganizationConfig
        ) {
          const validation =
            await plugin.instance.validateOrganizationConfig(scopeConfig);
          if (!validation.valid) {
            throw new BadRequestException(
              `Invalid organization config: ${validation.errors?.join(', ')}`,
            );
          }
        } else if (
          activation.scope === PluginScope.CALENDAR &&
          plugin.instance.validateCalendarConfig
        ) {
          const validation =
            await plugin.instance.validateCalendarConfig(scopeConfig);
          if (!validation.valid) {
            throw new BadRequestException(
              `Invalid calendar config: ${validation.errors?.join(', ')}`,
            );
          }
        }
      }

      if (
        sharedOverrides &&
        Object.keys(sharedOverrides).length > 0 &&
        plugin.instance.validateSharedConfig
      ) {
        const validation =
          await plugin.instance.validateSharedConfig(sharedOverrides);
        if (!validation.valid) {
          throw new BadRequestException(
            `Invalid shared overrides: ${validation.errors?.join(', ')}`,
          );
        }
      }

      if (scopeConfig && Object.keys(scopeConfig).length > 0) {
        let schema;
        if (activation.scope === PluginScope.ORGANIZATION) {
          schema = plugin.instance.configSchema?.scopes?.organization;
        } else if (activation.scope === PluginScope.CALENDAR) {
          schema = plugin.instance.configSchema?.scopes?.calendar;
        }

        activation.scopeConfig = schema
          ? this.configService.encryptConfig(scopeConfig, schema)
          : scopeConfig;
      }

      if (sharedOverrides && Object.keys(sharedOverrides).length > 0) {
        activation.sharedOverrides = plugin.instance.configSchema?.shared
          ? this.configService.encryptConfig(
              sharedOverrides,
              plugin.instance.configSchema.shared.schema,
            )
          : sharedOverrides;
      }

      await this.activationRepo.save(activation);

      this.eventEmitter.emit('plugin.config_updated', {
        pluginId,
        organizationId,
        calendarId,
        activationId: activation.id,
      });

      this.logger.info(
        `Updated config for plugin ${pluginId} at ${activation.scope} scope`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update activation config for plugin ${pluginId}`,
        error.stack,
      );
      throw error;
    }
  }

  async getRegistration(
    pluginId: string,
    organizationId: string,
  ): Promise<PluginRegistrationEntity | null> {
    return this.registrationRepo.findOne({
      where: { pluginId, organization: { id: organizationId } },
    });
  }

  async getActivationById(
    activationId: string,
    withRelations: boolean = false,
  ): Promise<PluginActivationEntity | null> {
    return this.activationRepo.findOne({
      where: { id: activationId },
      relations: withRelations
        ? ['organization', 'calendar', 'registration']
        : undefined,
    });
  }

  async getActivation(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
    withRelations: boolean = false,
  ): Promise<PluginActivationEntity | null> {
    const whereClause: any = {
      pluginId,
      organization: { id: organizationId },
    };

    if (calendarId) {
      whereClause.calendar = { id: calendarId };
    } else {
      whereClause.calendar = IsNull();
    }

    return this.activationRepo.findOne({
      where: whereClause,
      relations: withRelations
        ? ['organization', 'calendar', 'registration']
        : undefined,
    });
  }

  async getActivations(filters: {
    organizationId?: string;
    calendarId?: string;
    pluginId?: string;
    enabled?: boolean;
  }): Promise<PluginActivationEntity[]> {
    const query: any = {};

    if (filters.organizationId) {
      query.organization = { id: filters.organizationId };
    }

    if (filters.calendarId !== undefined) {
      if (filters.calendarId) {
        query.calendar = { id: filters.calendarId };
      } else {
        query.calendar = IsNull();
      }
    }

    if (filters.pluginId) {
      query.pluginId = filters.pluginId;
    }

    if (filters.enabled !== undefined) {
      query.enabled = filters.enabled;
    }

    return this.activationRepo.find({
      where: query,
      relations: ['organization', 'calendar'],
    });
  }

  async updateHealthCheck(
    activationId: string,
    result: {
      healthy: boolean;
      message?: string;
      responseTimeMs?: number;
      errorDetails?: Record<string, any>;
    },
  ): Promise<void> {
    try {
      const activation = await this.activationRepo.findOne({
        where: { id: activationId },
      });

      if (!activation) {
        this.logger.warn(
          `Activation ${activationId} not found for health check update`,
        );
        return;
      }

      let status: HealthCheckStatus;
      if (result.healthy) {
        status = HealthCheckStatus.HEALTHY;
      } else if (result.message?.includes('degraded')) {
        status = HealthCheckStatus.DEGRADED;
      } else {
        status = HealthCheckStatus.UNHEALTHY;
      }

      const healthCheck = this.healthCheckRepo.create({
        activation,
        status,
        message: result.message,
        responseTimeMs: result.responseTimeMs,
        errorDetails: result.errorDetails,
        checkedAt: new Date(),
      });

      await this.healthCheckRepo.save(healthCheck);

      this.logger.debug(
        `Created health check record for activation ${activationId}: ${status}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to create health check for activation ${activationId}`,
        error.stack,
      );
    }
  }

  async getOrganizationStats(organizationId: string): Promise<{
    totalRegistered: number;
    totalActive: number;
  }> {
    const registrations = await this.registrationRepo.find({
      where: { organization: { id: organizationId } },
    });

    const activations = await this.getActivations({
      organizationId,
      enabled: true,
    });

    return {
      totalRegistered: registrations.length,
      totalActive: activations.length,
    };
  }
}
