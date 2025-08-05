import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CalendarPluginConfig } from '../entities/calendar-plugin-config.entity';
import { CreateCalendarPluginConfigDto } from '../dto/create-calendar-plugin-config.dto';
import { UpdateCalendarPluginConfigDto } from '../dto/update-calendar-plugin-config.dto';
import { PluginConfiguration } from '../interfaces/plugin.interface';
import { ConfigManager } from './config-manager.service';
import { PluginFactory } from './plugin-factory.service';

@Injectable()
export class CalendarPluginConfigService {
  private readonly logger = new Logger(CalendarPluginConfigService.name);
  private readonly encryptionKey: string;

  constructor(
    @InjectRepository(CalendarPluginConfig)
    private readonly repository: Repository<CalendarPluginConfig>,
    private readonly configManager: ConfigManager,
    private readonly pluginFactory: PluginFactory,
  ) {
    this.encryptionKey =
      process.env.PLUGIN_ENCRYPTION_KEY || 'default-key-change-me';
  }

  async create(
    calendarId: string,
    organizationId: string,
    dto: CreateCalendarPluginConfigDto,
  ): Promise<CalendarPluginConfig> {
    const availablePlugins = this.pluginFactory.getAvailablePlugins();
    if (!availablePlugins.includes(dto.pluginName)) {
      throw new BadRequestException(
        `Plugin '${dto.pluginName}' is not available`,
      );
    }

    const existingConfig = await this.findByCalendarAndPlugin(
      calendarId,
      dto.pluginName,
    );
    if (existingConfig) {
      throw new BadRequestException(
        `Plugin '${dto.pluginName}' is already configured for this calendar`,
      );
    }

    const config = this.repository.create({
      calendarId,
      organizationId,
      pluginName: dto.pluginName,
      pluginVersion: dto.pluginVersion,
      credentials: this.encryptCredentials(dto.credentials || {}),
      settings: dto.settings || {},
      metadata: dto.metadata || {},
      enabled: dto.enabled ?? true,
      maxRetries: dto.maxRetries ?? 3,
    });

    const savedConfig = await this.repository.save(config);

    try {
      const mergedConfig = await this.configManager.getPluginConfig(
        organizationId,
        dto.pluginName,
        calendarId,
      );

      if (mergedConfig) {
        await this.validatePluginConfig(dto.pluginName, mergedConfig);
      }
    } catch (error) {
      await this.repository.delete(savedConfig.id);
      throw new BadRequestException(
        `Configuration validation failed: ${error.message}`,
      );
    }

    this.logger.log(
      `Created calendar plugin config for ${dto.pluginName} on calendar ${calendarId}`,
    );

    return savedConfig;
  }

  async findByCalendar(calendarId: string): Promise<CalendarPluginConfig[]> {
    return this.repository.find({ where: { calendarId } });
  }

  async findByCalendarAndPlugin(
    calendarId: string,
    pluginName: string,
  ): Promise<CalendarPluginConfig | null> {
    return this.repository.findOne({ where: { calendarId, pluginName } });
  }

  async update(
    id: string,
    dto: UpdateCalendarPluginConfigDto,
  ): Promise<CalendarPluginConfig> {
    const config = await this.repository.findOne({ where: { id } });
    if (!config) {
      throw new NotFoundException('Calendar plugin configuration not found');
    }

    if (dto.credentials) {
      dto.credentials = this.encryptCredentials(dto.credentials);
    }

    Object.assign(config, dto);
    const updatedConfig = await this.repository.save(config);

    if (dto.credentials || dto.settings || dto.metadata) {
      try {
        const mergedConfig = await this.configManager.getPluginConfig(
          config.organizationId,
          config.pluginName,
          config.calendarId,
        );

        if (mergedConfig) {
          await this.validatePluginConfig(config.pluginName, mergedConfig);
        }
      } catch (error) {
        throw new BadRequestException(
          `Configuration validation failed: ${error.message}`,
        );
      }
    }

    this.logger.log(`Updated calendar plugin config ${id}`);
    return updatedConfig;
  }

  async delete(id: string): Promise<void> {
    const config = await this.repository.findOne({ where: { id } });
    if (!config) {
      throw new NotFoundException('Calendar plugin configuration not found');
    }

    await this.repository.delete(id);
    this.logger.log(`Deleted calendar plugin config ${id}`);
  }

  async getMergedConfiguration(
    calendarId: string,
    pluginName: string,
  ): Promise<PluginConfiguration | null> {
    const calendarConfig = await this.findByCalendarAndPlugin(
      calendarId,
      pluginName,
    );
    if (!calendarConfig || !calendarConfig.enabled) {
      return null;
    }

    return this.configManager.getPluginConfig(
      calendarConfig.organizationId,
      pluginName,
      calendarId,
    );
  }

  private async validatePluginConfig(
    pluginName: string,
    config: PluginConfiguration,
  ): Promise<void> {
    const pluginInfo = this.pluginFactory.getPluginInfo(pluginName);
    if (!pluginInfo) {
      throw new Error(`Plugin ${pluginName} not found`);
    }

    const plugin = await this.pluginFactory.createPluginInstance(
      pluginName,
      config,
    );
    const validationResult = await plugin.validateConfiguration(config);

    await plugin.teardown();

    if (!validationResult.isValid) {
      throw new Error(validationResult.errors.join(', '));
    }
  }

  private encryptCredentials(
    credentials: Record<string, any>,
  ): Record<string, any> {
    const encrypted = { ...credentials };

    for (const [key, value] of Object.entries(encrypted)) {
      if (typeof value === 'string' && this.isSensitiveField(key)) {
        encrypted[key] = Buffer.from(value).toString('base64');
      }
    }

    return encrypted;
  }

  private isSensitiveField(fieldName: string): boolean {
    const sensitiveFields = [
      'password',
      'token',
      'secret',
      'key',
      'credential',
    ];
    return sensitiveFields.some((field) =>
      fieldName.toLowerCase().includes(field),
    );
  }
}
