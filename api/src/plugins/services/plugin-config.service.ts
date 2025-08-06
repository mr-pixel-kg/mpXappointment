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

  async findById(id: string): Promise<PluginConfig | null> {
    const config = await this.configRepo.findOne({ where: { id } });
    if (config) {
      config.credentials = this.decryptSensitiveData(config.credentials);
    }
    return config;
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

  async findEnabledByOrganization(
    organizationId: string,
  ): Promise<PluginConfig[]> {
    const configs = await this.configRepo.find({
      where: { organizationId, enabled: true },
      order: { pluginName: 'ASC' },
    });

    return configs.map((config) => ({
      ...config,
      credentials: this.decryptSensitiveData(config.credentials),
    }));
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

    await this.syncLogRepo.delete({ pluginConfigId: id });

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
    try {
      const crypto = require('crypto');
      const algorithm = 'aes-256-gcm';
      let secretKey =
        process.env.PLUGIN_ENCRYPTION_KEY ||
        'default-key-change-in-production-must-be-32-bytes';

      if (secretKey.length < 32) {
        secretKey = secretKey.padEnd(32, '0');
      } else if (secretKey.length > 32) {
        secretKey = secretKey.substring(0, 32);
      }

      const iv = crypto.randomBytes(16);

      const cipher = crypto.createCipherGCM(
        algorithm,
        Buffer.from(secretKey),
        iv,
      );

      const plaintext = JSON.stringify(data);
      let encrypted = cipher.update(plaintext, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      const authTag = cipher.getAuthTag();

      return {
        _encrypted: true,
        _iv: iv.toString('hex'),
        _authTag: authTag.toString('hex'),
        _data: encrypted,
      };
    } catch (error) {
      this.logger.error(`Failed to encrypt credentials: ${error.message}`);
      return data;
    }
  }

  private decryptSensitiveData(data: Record<string, any>): Record<string, any> {
    if (!data || !data._encrypted) {
      return data;
    }

    try {
      const crypto = require('crypto');
      const algorithm = 'aes-256-gcm';
      let secretKey =
        process.env.PLUGIN_ENCRYPTION_KEY ||
        'default-key-change-in-production-must-be-32-bytes';

      if (secretKey.length < 32) {
        secretKey = secretKey.padEnd(32, '0');
      } else if (secretKey.length > 32) {
        secretKey = secretKey.substring(0, 32);
      }

      const iv = Buffer.from(data._iv, 'hex');
      const authTag = Buffer.from(data._authTag, 'hex');
      const encrypted = data._data;

      const decipher = crypto.createDecipherGCM(
        algorithm,
        Buffer.from(secretKey),
        iv,
      );
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return JSON.parse(decrypted);
    } catch (error) {
      this.logger.error(`Failed to decrypt credentials: ${error.message}`);
      this.logger.warn('Returning empty credentials due to decryption failure');
      return {};
    }
  }
}
