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
import { PluginConfigService } from './plugin-config.service';
import { PluginFactoryService } from './plugin-factory.service';
import { PluginConfiguration } from '../interfaces/plugin.interface';

@Injectable()
export class CalendarPluginConfigService {
  private readonly logger = new Logger(CalendarPluginConfigService.name);
  private readonly encryptionKey: string;

  constructor(
    @InjectRepository(CalendarPluginConfig)
    private readonly calendarPluginConfigRepository: Repository<CalendarPluginConfig>,
    private readonly pluginConfigService: PluginConfigService,
    private readonly pluginFactory: PluginFactoryService,
  ) {
    this.encryptionKey =
      process.env.PLUGIN_ENCRYPTION_KEY || 'default-key-change-me';
  }

  async create(
    calendarId: string,
    organizationId: string,
    createDto: CreateCalendarPluginConfigDto,
  ): Promise<CalendarPluginConfig> {
    const availablePlugins = this.pluginFactory.getAvailablePlugins();
    if (!availablePlugins.includes(createDto.pluginName)) {
      throw new BadRequestException(
        `Plugin '${createDto.pluginName}' is not available`,
      );
    }

    const existingConfig = await this.findByCalendarAndPlugin(
      calendarId,
      createDto.pluginName,
    );
    if (existingConfig) {
      throw new BadRequestException(
        `Plugin '${createDto.pluginName}' is already configured for this calendar`,
      );
    }

    const mergedConfig = await this.createMergedConfiguration(
      calendarId,
      organizationId,
      createDto.pluginName,
      createDto.credentials || {},
      createDto.settings || {},
      createDto.metadata || {},
    );

    const plugin = this.pluginFactory.getPlugin(createDto.pluginName);
    if (plugin) {
      const validationResult = await plugin.validateConfiguration(mergedConfig);
      if (!validationResult.isValid) {
        throw new BadRequestException(
          `Configuration validation failed: ${validationResult.errors.join(', ')}`,
        );
      }
    }

    const encryptedCredentials = createDto.credentials
      ? this.encryptSensitiveData(createDto.credentials, createDto.pluginName)
      : {};

    const config = this.calendarPluginConfigRepository.create({
      calendarId,
      organizationId,
      pluginName: createDto.pluginName,
      pluginVersion: createDto.pluginVersion,
      credentials: encryptedCredentials,
      settings: createDto.settings || {},
      metadata: createDto.metadata || {},
      enabled: createDto.enabled ?? true,
      maxRetries: createDto.maxRetries ?? 3,
    });

    const savedConfig = await this.calendarPluginConfigRepository.save(config);
    this.logger.log(
      `Created calendar plugin config for ${createDto.pluginName} on calendar ${calendarId}`,
    );

    return savedConfig;
  }

  async findByCalendar(calendarId: string): Promise<CalendarPluginConfig[]> {
    return await this.calendarPluginConfigRepository.find({
      where: { calendarId },
    });
  }

  async findByCalendarAndPlugin(
    calendarId: string,
    pluginName: string,
  ): Promise<CalendarPluginConfig | null> {
    return await this.calendarPluginConfigRepository.findOne({
      where: { calendarId, pluginName },
    });
  }

  async findByOrganization(
    organizationId: string,
  ): Promise<CalendarPluginConfig[]> {
    return await this.calendarPluginConfigRepository.find({
      where: { organizationId },
      relations: ['calendar'],
    });
  }

  async update(
    id: string,
    updateDto: UpdateCalendarPluginConfigDto,
  ): Promise<CalendarPluginConfig> {
    const config = await this.calendarPluginConfigRepository.findOne({
      where: { id },
    });

    if (!config) {
      throw new NotFoundException('Calendar plugin configuration not found');
    }

    if (updateDto.credentials || updateDto.settings) {
      const mergedConfig = await this.createMergedConfiguration(
        config.calendarId,
        config.organizationId,
        config.pluginName,
        updateDto.credentials ||
          this.decryptSensitiveData(config.credentials, config.pluginName),
        updateDto.settings || config.settings,
        updateDto.metadata || config.metadata || {},
      );

      const plugin = this.pluginFactory.getPlugin(config.pluginName);
      if (plugin) {
        const validationResult =
          await plugin.validateConfiguration(mergedConfig);
        if (!validationResult.isValid) {
          throw new BadRequestException(
            `Configuration validation failed: ${validationResult.errors.join(', ')}`,
          );
        }
      }
    }

    if (updateDto.credentials) {
      updateDto.credentials = this.encryptSensitiveData(
        updateDto.credentials,
        config.pluginName,
      );
    }

    Object.assign(config, updateDto);
    const updatedConfig =
      await this.calendarPluginConfigRepository.save(config);

    this.logger.log(`Updated calendar plugin config ${id}`);
    return updatedConfig;
  }

  async delete(id: string): Promise<void> {
    const config = await this.calendarPluginConfigRepository.findOne({
      where: { id },
    });
    if (!config) {
      throw new NotFoundException('Calendar plugin configuration not found');
    }

    await this.calendarPluginConfigRepository.delete(id);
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

    const calendarCredentials = this.decryptSensitiveData(
      calendarConfig.credentials,
      pluginName,
    );

    return this.createMergedConfiguration(
      calendarId,
      calendarConfig.organizationId,
      pluginName,
      calendarCredentials,
      calendarConfig.settings,
      calendarConfig.metadata || {},
    );
  }

  private encryptSensitiveData(
    data: Record<string, any>,
    pluginName: string,
  ): Record<string, any> {
    const plugin = this.pluginFactory.getPlugin(pluginName);
    if (!plugin) {
      return data;
    }

    const orgSchema = plugin.getOrganizationConfigurationSchema?.();
    const calSchema = plugin.getCalendarConfigurationSchema?.();
    const allFields = [
      ...(orgSchema?.fields || []),
      ...(calSchema?.fields || []),
    ];
    const sensitiveFields = allFields
      .filter((field) => field.sensitive)
      .map((field) => field.key);

    const encryptedData = { ...data };

    for (const field of sensitiveFields) {
      if (encryptedData[field]) {
        const encrypted = Buffer.from(String(encryptedData[field])).toString(
          'base64',
        );
        encryptedData[field] = encrypted;
      }
    }

    return encryptedData;
  }

  private async createMergedConfiguration(
    calendarId: string,
    organizationId: string,
    pluginName: string,
    calendarCredentials: Record<string, any>,
    calendarSettings: Record<string, any>,
    calendarMetadata: Record<string, any>,
  ): Promise<PluginConfiguration> {
    const orgConfig =
      await this.pluginConfigService.findByOrganizationAndPlugin(
        organizationId,
        pluginName,
      );

    const mergedCredentials = {
      ...(orgConfig?.credentials || {}),
      ...calendarCredentials,
    };

    const mergedSettings = {
      ...(orgConfig?.settings || {}),
      ...calendarSettings,
    };

    const mergedMetadata = {
      ...(orgConfig?.metadata || {}),
      ...calendarMetadata,
    };

    return {
      calendarId,
      organizationId,
      credentials: mergedCredentials,
      settings: mergedSettings,
      metadata: mergedMetadata,
    };
  }

  private decryptSensitiveData(
    data: Record<string, any>,
    pluginName: string,
  ): Record<string, any> {
    const plugin = this.pluginFactory.getPlugin(pluginName);
    if (!plugin) {
      return data;
    }

    const orgSchema = plugin.getOrganizationConfigurationSchema?.();
    const calSchema = plugin.getCalendarConfigurationSchema?.();
    const allFields = [
      ...(orgSchema?.fields || []),
      ...(calSchema?.fields || []),
    ];
    const sensitiveFields = allFields
      .filter((field) => field.sensitive)
      .map((field) => field.key);

    const decryptedData = { ...data };

    for (const field of sensitiveFields) {
      if (decryptedData[field]) {
        try {
          decryptedData[field] = Buffer.from(
            String(decryptedData[field]),
            'base64',
          ).toString('utf8');
        } catch (error) {
          this.logger.warn(
            `Failed to decrypt field ${field} for plugin ${pluginName}: ${error.message}`,
          );
        }
      }
    }

    return decryptedData;
  }
}
