import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PluginIdEnum, PluginScope } from '../../constants/plugin.constants';
import { CalendarPluginConfig } from '../../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../../entities/organization-plugin-config.entity';
import type { EffectivePluginConfig, PluginManifest } from '../interfaces/plugin.interface';
import { PluginQuotaPort } from '../interfaces/plugin-quota.port';
import { PluginRegistryService } from './plugin-registry.service';

@Injectable()
export class PluginConfigService {
  private readonly logger = new Logger(PluginConfigService.name);

  constructor(
    @InjectRepository(OrganizationPluginConfig)
    private readonly orgConfigRepo: Repository<OrganizationPluginConfig>,
    @InjectRepository(CalendarPluginConfig)
    private readonly calConfigRepo: Repository<CalendarPluginConfig>,
    private readonly pluginRegistry: PluginRegistryService,
    @Inject(PluginQuotaPort)
    private readonly quotaService: PluginQuotaPort,
  ) {}

  async getEffectiveConfig(
    pluginId: PluginIdEnum | string,
    organizationId: string,
    calendarId?: string,
  ): Promise<EffectivePluginConfig | null> {
    const manifest = this.pluginRegistry.getManifest(pluginId as PluginIdEnum);
    if (!manifest) {
      this.logger.warn(`Plugin ${pluginId} not found in registry`);
      return null;
    }

    const hasOrgScope = manifest.scopes.includes(PluginScope.ORGANIZATION);
    const hasCalScope = manifest.scopes.includes(PluginScope.CALENDAR);

    const isProvisioned = await this.quotaService.isPluginProvisioned(organizationId, pluginId);
    if (!isProvisioned) {
      this.logger.debug(`Plugin ${pluginId} not provisioned for org ${organizationId}`);
      return null;
    }

    let orgConfig: OrganizationPluginConfig | null = null;
    let calConfig: CalendarPluginConfig | null = null;

    if (hasOrgScope) {
      orgConfig = await this.orgConfigRepo.findOne({
        where: {
          organization: { id: organizationId },
          pluginId: pluginId as PluginIdEnum,
          isEnabled: true,
        },
      });
      if (!orgConfig && !hasCalScope) {
        this.logger.debug(`Plugin ${pluginId} not enabled for org ${organizationId}`);
        return null;
      }
    }

    if (hasCalScope && calendarId) {
      calConfig = await this.calConfigRepo.findOne({
        where: {
          calendar: { id: calendarId },
          pluginId: pluginId as PluginIdEnum,
          isEnabled: true,
        },
      });
      if (!calConfig && !hasOrgScope) {
        this.logger.debug(`Plugin ${pluginId} not enabled for calendar ${calendarId}`);
        return null;
      }
    }

    if (!orgConfig && !calConfig) {
      return null;
    }

    return this.buildEffectiveConfig(manifest, orgConfig, calConfig, organizationId, calendarId);
  }

  private buildEffectiveConfig(
    manifest: PluginManifest,
    orgConfig: OrganizationPluginConfig | null,
    calConfig: CalendarPluginConfig | null,
    organizationId: string,
    calendarId?: string,
  ): EffectivePluginConfig {
    const config: Record<string, unknown> = {};

    if (orgConfig?.config) {
      Object.assign(config, orgConfig.config);
    }

    if (calConfig?.config) {
      Object.assign(config, calConfig.config);
    }

    if (manifest.configSchema.calendar) {
      for (const [key, field] of Object.entries(manifest.configSchema.calendar)) {
        if (field.inheritsFrom && config[key] === undefined && orgConfig?.config) {
          config[key] = orgConfig.config[field.inheritsFrom];
        }
      }
    }

    return {
      pluginId: manifest.id as PluginIdEnum,
      organizationId,
      calendarId,
      config,
      isEnabled: true,
    };
  }

  async getOrganizationPluginConfig(
    organizationId: string,
    pluginId: PluginIdEnum,
  ): Promise<OrganizationPluginConfig | null> {
    return this.orgConfigRepo.findOne({
      where: {
        organization: { id: organizationId },
        pluginId,
      },
    });
  }

  async getCalendarPluginConfig(
    calendarId: string,
    pluginId: PluginIdEnum,
  ): Promise<CalendarPluginConfig | null> {
    return this.calConfigRepo.findOne({
      where: {
        calendar: { id: calendarId },
        pluginId,
      },
    });
  }

  async getOrganizationPlugins(organizationId: string): Promise<OrganizationPluginConfig[]> {
    return this.orgConfigRepo.find({
      where: { organization: { id: organizationId } },
      order: { createdAt: 'ASC' },
    });
  }

  async getCalendarPlugins(calendarId: string): Promise<CalendarPluginConfig[]> {
    return this.calConfigRepo.find({
      where: { calendar: { id: calendarId } },
      order: { createdAt: 'ASC' },
    });
  }
}
