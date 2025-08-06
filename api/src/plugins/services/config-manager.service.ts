import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PluginConfig } from '../entities/plugin-config.entity';
import { CalendarPluginConfig } from '../entities/calendar-plugin-config.entity';
import { PluginConfiguration } from '../interfaces/plugin.interface';

@Injectable()
export class ConfigManager {
  private readonly logger = new Logger(ConfigManager.name);

  constructor(
    @InjectRepository(PluginConfig)
    private readonly organizationConfigRepo: Repository<PluginConfig>,
    @InjectRepository(CalendarPluginConfig)
    private readonly calendarConfigRepo: Repository<CalendarPluginConfig>,
  ) {}

  async getPluginConfig(
    organizationId: string,
    pluginName: string,
    calendarId?: string,
  ): Promise<PluginConfiguration | null> {
    this.logger.debug(
      `Getting config for plugin: ${pluginName}, org: ${organizationId}, calendar: ${calendarId || 'none'}`,
    );

    const orgConfig = await this.getOrganizationConfig(
      organizationId,
      pluginName,
    );
    if (!orgConfig) {
      this.logger.debug(`No organization config found for ${pluginName}`);
      return null;
    }

    if (!calendarId) {
      return this.createPluginConfiguration(orgConfig, null);
    }

    const calendarConfig = await this.getCalendarConfig(calendarId, pluginName);
    if (!calendarConfig) {
      this.logger.debug(
        `No calendar config found for ${pluginName} on calendar ${calendarId}`,
      );
      return null;
    }

    return this.createPluginConfiguration(orgConfig, calendarConfig);
  }

  async getAllEnabledConfigs(
    organizationId: string,
    calendarId?: string,
  ): Promise<Array<{ pluginName: string; config: PluginConfiguration }>> {
    const results: Array<{ pluginName: string; config: PluginConfiguration }> =
      [];

    if (calendarId) {
      const calendarConfigs = await this.calendarConfigRepo.find({
        where: { calendarId, enabled: true },
      });

      for (const calendarConfig of calendarConfigs) {
        const config = await this.getPluginConfig(
          organizationId,
          calendarConfig.pluginName,
          calendarId,
        );
        if (config) {
          results.push({ pluginName: calendarConfig.pluginName, config });
        } else {
          this.logger.warn(
            `No effective configuration found for plugin ${calendarConfig.pluginName} on calendar ${calendarId}`,
          );
        }
      }

      if (results.length === 0) {
        return this.getAllEnabledConfigs(organizationId);
      }
    } else {
      const orgConfigs = await this.organizationConfigRepo.find({
        where: { organizationId, enabled: true },
      });

      for (const orgConfig of orgConfigs) {
        const config = await this.getPluginConfig(
          organizationId,
          orgConfig.pluginName,
        );
        if (config) {
          results.push({ pluginName: orgConfig.pluginName, config });
        }
      }
    }

    return results;
  }

  private async getOrganizationConfig(
    organizationId: string,
    pluginName: string,
  ): Promise<PluginConfig | null> {
    return this.organizationConfigRepo.findOne({
      where: { organizationId, pluginName, enabled: true },
    });
  }

  private async getCalendarConfig(
    calendarId: string,
    pluginName: string,
  ): Promise<CalendarPluginConfig | null> {
    return this.calendarConfigRepo.findOne({
      where: { calendarId, pluginName, enabled: true },
    });
  }

  private createPluginConfiguration(
    orgConfig: PluginConfig,
    calendarConfig: CalendarPluginConfig | null,
  ): PluginConfiguration {
    const baseConfig = {
      organizationId: orgConfig.organizationId,
      calendarId: calendarConfig?.calendarId,
      credentials: { ...orgConfig.credentials },
      settings: { ...orgConfig.settings },
      metadata: { ...(orgConfig.metadata || {}) },
    };

    if (calendarConfig) {
      const decryptedCalendarCredentials = this.decryptCredentials(
        calendarConfig.credentials,
      );

      const mergedConfig = {
        ...baseConfig,
        calendarId: calendarConfig.calendarId,
        credentials: {
          ...baseConfig.credentials,
          ...decryptedCalendarCredentials,
        },
        settings: { ...baseConfig.settings, ...calendarConfig.settings },
        metadata: {
          ...baseConfig.metadata,
          ...(calendarConfig.metadata || {}),
        },
      };

      return mergedConfig;
    }

    return baseConfig;
  }

  private decryptCredentials(
    encryptedCredentials: Record<string, any>,
  ): Record<string, any> {
    const decrypted = { ...encryptedCredentials };

    for (const [key, value] of Object.entries(decrypted)) {
      if (typeof value === 'string' && this.isBase64(value)) {
        try {
          decrypted[key] = Buffer.from(value, 'base64').toString('utf8');
        } catch (error) {
          this.logger.warn(`Failed to decrypt field ${key}: ${error.message}`);
        }
      }
    }

    return decrypted;
  }

  private isBase64(str: string): boolean {
    try {
      return Buffer.from(str, 'base64').toString('base64') === str;
    } catch {
      return false;
    }
  }
}
