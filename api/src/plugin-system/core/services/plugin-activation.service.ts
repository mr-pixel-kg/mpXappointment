import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PluginActivationEntity } from '../entities/plugin-activation.entity';
import { PluginScope } from '../interfaces/plugin.interface';
import { PluginRegistryService } from './plugin-registry.service';
import { PluginStorageService } from './plugin-storage.service';

interface ActivatePluginDto {
  pluginId: string;
  organizationId: string;
  calendarId?: string;
  baseConfig?: Record<string, any>;
  localConfig?: Record<string, any>;
}

@Injectable()
export class PluginActivationService {
  private readonly logger = new Logger(PluginActivationService.name);

  constructor(
    @InjectRepository(PluginActivationEntity)
    private readonly activationRepository: Repository<PluginActivationEntity>,
    private readonly registryService: PluginRegistryService,
    private readonly eventEmitter: EventEmitter2,
    private readonly storageService: PluginStorageService,
  ) {}

  async activatePlugin(dto: ActivatePluginDto): Promise<string> {
    const { pluginId, organizationId, calendarId, baseConfig, localConfig } =
      dto;

    try {
      const plugin = this.registryService.getPlugin(pluginId);
      if (!plugin) {
        throw new Error(`Plugin ${pluginId} not found`);
      }

      const existing = await this.activationRepository.findOne({
        where: {
          pluginId,
          organizationId,
          calendarId: calendarId || IsNull(),
        },
      });

      if (existing && existing.enabled) {
        throw new Error(
          `Plugin ${pluginId} is already activated for this scope`,
        );
      }

      const scope = calendarId
        ? PluginScope.CALENDAR
        : PluginScope.ORGANIZATION;

      if (!plugin.metadata.supportedScopes.includes(scope)) {
        throw new Error(`Plugin ${pluginId} does not support ${scope} scope`);
      }

      const activation = this.activationRepository.create({
        pluginId,
        organizationId,
        calendarId,
        scope,
        baseConfig: baseConfig || {},
        localConfig: localConfig || {},
        enabled: true,
      });

      const saved = await this.activationRepository.save(activation);

      this.eventEmitter.emit('plugin.activated', {
        pluginId,
        organizationId,
        calendarId,
        activationId: saved.id,
      });

      this.logger.log(
        `Activated plugin ${pluginId} for org ${organizationId}${calendarId ? ` calendar ${calendarId}` : ''}`,
      );

      return saved.id;
    } catch (error) {
      this.logger.error(`Failed to activate plugin ${pluginId}`, error.stack);
      throw error;
    }
  }

  async removePlugin(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
  ): Promise<void> {
    try {
      const activation = await this.getEffectiveActivation(
        pluginId,
        organizationId,
        calendarId,
      );

      if (!activation) {
        throw new Error(`Plugin ${pluginId} is not activated for this scope`);
      }

      this.eventEmitter.emit('plugin.removed', {
        pluginId,
        organizationId,
        calendarId,
        activationId: activation.id,
      });

      const storage = this.storageService.getPluginStorage(
        pluginId,
        organizationId,
        calendarId,
      );
      await storage.clear();

      await this.activationRepository.remove(activation);

      this.logger.log(
        `Removed plugin ${pluginId} for org ${organizationId}${calendarId ? ` calendar ${calendarId}` : ''}`,
      );
    } catch (error) {
      this.logger.error(`Failed to remove plugin ${pluginId}`, error.stack);
      throw error;
    }
  }

  async updateActivationConfig(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
    baseConfig: Record<string, any>,
    localConfig: Record<string, any>,
  ): Promise<void> {
    try {
      const activation = await this.activationRepository.findOne({
        where: {
          pluginId,
          organizationId,
          calendarId: calendarId || IsNull(),
        },
      });

      if (!activation) {
        throw new Error(`Plugin ${pluginId} is not activated for this scope`);
      }

      activation.baseConfig = baseConfig;
      activation.localConfig = localConfig;
      activation.updatedAt = new Date();

      await this.activationRepository.save(activation);

      this.eventEmitter.emit('plugin.config_updated', {
        pluginId,
        organizationId,
        calendarId,
        activationId: activation.id,
        baseConfig,
        localConfig,
      });

      this.logger.log(
        `Updated config for plugin ${pluginId} org ${organizationId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update config for plugin ${pluginId}`,
        error.stack,
      );
      throw error;
    }
  }

  async getEffectiveActivation(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ): Promise<PluginActivationEntity | null> {
    if (calendarId) {
      const calendarActivation = await this.activationRepository.findOne({
        where: {
          pluginId,
          organizationId,
          calendarId,
        },
      });

      if (calendarActivation) {
        return calendarActivation;
      }
    }

    const orgActivation = await this.activationRepository.findOne({
      where: {
        pluginId,
        organizationId,
        calendarId: IsNull(),
      },
    });

    return orgActivation;
  }

  async getActivationById(
    activationId: string,
  ): Promise<PluginActivationEntity | null> {
    return this.activationRepository.findOne({ where: { id: activationId } });
  }

  async getActivations(filters: {
    organizationId: string;
    calendarId?: string;
    pluginId?: string;
    enabled?: boolean;
  }): Promise<PluginActivationEntity[]> {
    const query: any = {
      organizationId: filters.organizationId,
    };

    if (filters.calendarId !== undefined) {
      query.calendarId = filters.calendarId || IsNull();
    }

    if (filters.pluginId) {
      query.pluginId = filters.pluginId;
    }

    if (filters.enabled !== undefined) {
      query.enabled = filters.enabled;
    }

    return this.activationRepository.find({ where: query });
  }

  async updateHealthCheck(
    activationId: string,
    result: { healthy: boolean; message?: string },
  ): Promise<void> {
    try {
      await this.activationRepository.update(
        { id: activationId },
        {
          lastHealthCheckAt: new Date(),
          lastHealthCheckResult: {
            ...result,
            checkedAt: new Date(),
          },
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to update health check for activation ${activationId}`,
        error.stack,
      );
    }
  }

  async getOrganizationStats(organizationId: string): Promise<{
    totalActive: number;
    byCategory: Record<string, number>;
  }> {
    const activations = await this.getActivations({
      organizationId,
      enabled: true,
    });

    const byCategory: Record<string, number> = {};

    for (const activation of activations) {
      const plugin = this.registryService.getPlugin(activation.pluginId);
      if (!plugin) continue;

      const category = plugin.metadata.category;
      byCategory[category] = (byCategory[category] || 0) + 1;
    }

    return {
      totalActive: activations.length,
      byCategory,
    };
  }
}
