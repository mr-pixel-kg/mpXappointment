import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PluginConfig } from '../entities/plugin-config.entity';
import { PluginSyncLog } from '../entities/plugin-sync-log.entity';
import { CalendarPluginConfig } from '../entities/calendar-plugin-config.entity';
import { CreatePluginConfigDto } from '../dto/create-plugin-config.dto';
import { UpdatePluginConfigDto } from '../dto/update-plugin-config.dto';

@Injectable()
export class PluginConfigService {
  private readonly logger = new Logger(PluginConfigService.name);

  constructor(
    @InjectRepository(PluginConfig)
    private readonly configRepo: Repository<PluginConfig>,
    @InjectRepository(PluginSyncLog)
    private readonly syncLogRepo: Repository<PluginSyncLog>,
    @InjectRepository(CalendarPluginConfig)
    private readonly calendarConfigRepo: Repository<CalendarPluginConfig>,
  ) {}
  async create(
    createDto: CreatePluginConfigDto & { organizationId: string },
  ): Promise<PluginConfig> {
    try {
      const existing = await this.findByOrganizationAndPlugin(
        createDto.organizationId,
        createDto.pluginName,
      );

      if (existing) {
        throw new Error(
          `Plugin configuration for '${createDto.pluginName}' already exists`,
        );
      }

      const config = this.configRepo.create({
        organizationId: createDto.organizationId,
        pluginName: createDto.pluginName,
        pluginVersion: createDto.pluginVersion,
        credentials: this.encryptSensitiveData(createDto.credentials),
        settings: createDto.settings || {},
        metadata: createDto.metadata,
        enabled: createDto.enabled ?? true,
        maxRetries: createDto.maxRetries ?? 3,
        createdBy: createDto.createdBy,
      });

      const saved = await this.configRepo.save(config);
      this.logger.log(
        `Created plugin configuration for '${createDto.pluginName}' in org '${createDto.organizationId}'`,
      );

      return saved;
    } catch (error) {
      this.logger.error(
        `Failed to create plugin configuration: ${error.message}`,
      );
      throw error;
    }
  }

  async findByOrganization(organizationId: string): Promise<PluginConfig[]> {
    const configs = await this.configRepo.find({
      where: { organizationId },
      order: { pluginName: 'ASC', createdAt: 'DESC' },
    });

    return configs.map((config) => ({
      ...config,
      credentials: this.decryptSensitiveData(config.credentials),
    }));
  }

  async findByOrganizationAndPlugin(
    organizationId: string,
    pluginName: string,
  ): Promise<PluginConfig | null> {
    const config = await this.configRepo.findOne({
      where: { organizationId, pluginName },
    });

    if (config) {
      config.credentials = this.decryptSensitiveData(config.credentials);
    }

    return config;
  }

  async update(
    id: string,
    updateDto: UpdatePluginConfigDto,
  ): Promise<PluginConfig> {
    const config = await this.configRepo.findOne({ where: { id } });

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration with id '${id}' not found`,
      );
    }

    if (updateDto.credentials) {
      config.credentials = this.encryptSensitiveData(updateDto.credentials);
    }

    Object.assign(config, {
      ...updateDto,
      credentials: config.credentials,
    });

    const updated = await this.configRepo.save(config);

    this.logger.log(
      `Updated plugin configuration for '${config.pluginName}' in org '${config.organizationId}'`,
    );

    updated.credentials = this.decryptSensitiveData(updated.credentials);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const config = await this.configRepo.findOne({ where: { id } });

    if (!config) {
      throw new NotFoundException(
        `Plugin configuration with id '${id}' not found`,
      );
    }

    await this.syncLogRepo.delete({ pluginConfig: { id } });

    await this.configRepo.remove(config);

    this.logger.log(
      `Deleted plugin configuration for '${config.pluginName}' in org '${config.organizationId}' and related records`,
    );
  }

  async updateHealthStatus(
    id: string,
    status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown',
  ): Promise<void> {
    await this.configRepo.update(id, { healthStatus: status });
  }

  private encryptSensitiveData(data: Record<string, any>): Record<string, any> {
    // TODO: Implement encryption for sensitive data
    // For now, returning data as it is
    return data;
  }

  private decryptSensitiveData(data: Record<string, any>): Record<string, any> {
    // TODO: Implement decryption for sensitive data
    // For now, returning data as is
    return data;
  }
}
