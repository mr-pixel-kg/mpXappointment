import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { PluginIdEnum, PluginScope } from '../constants/plugin.constants';
import {
  InstallCalendarPluginDto,
  UpdateCalendarPluginDto,
} from '../dto/configure-calendar-plugin.dto';
import type { PluginConfigDto, PluginListItemDto } from '../dto/plugin-response.dto';
import { CalendarPluginConfig } from '../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../entities/organization-plugin-config.entity';
import { PluginConfigService } from '../infrastructure/services/plugin-config.service';
import { PluginRegistryService } from '../infrastructure/services/plugin-registry.service';
import { PluginContextFactory } from '../infrastructure/services/plugin-context.factory';
import { PluginQuotaPort } from '../infrastructure/interfaces/plugin-quota.port';
import type { ConfigField, PluginManifest } from '../infrastructure/interfaces/plugin.interface';
import {
  isDynamicOptionsProvider,
  isOAuthStatusProvider,
} from '../infrastructure/utils/plugin-type-guards';
import { assertValidPluginConfig } from '../infrastructure/utils/plugin-config.validator';

@Injectable()
export class CalendarPluginsService {
  private readonly logger = new Logger(CalendarPluginsService.name);

  constructor(
    @InjectRepository(CalendarPluginConfig)
    private readonly calPluginRepo: Repository<CalendarPluginConfig>,
    @InjectRepository(OrganizationPluginConfig)
    private readonly orgPluginRepo: Repository<OrganizationPluginConfig>,
    private readonly pluginRegistry: PluginRegistryService,
    private readonly pluginConfigService: PluginConfigService,
    private readonly auditService: AuditService,
    @Inject(PluginQuotaPort)
    private readonly quotaService: PluginQuotaPort,
    private readonly pluginContextFactory: PluginContextFactory,
  ) {}

  async getPlugins(
    organizationId: string,
    calendarId: string,
    lang?: string,
  ): Promise<PluginListItemDto[]> {
    const allManifests = this.pluginRegistry.getAllManifests();

    const orgConfigs = await this.orgPluginRepo.find({
      where: { organization: { id: organizationId } },
    });
    const orgConfigMap = new Map<string, (typeof orgConfigs)[0]>(
      orgConfigs.map((c) => [c.pluginId, c]),
    );

    const calConfigs = await this.calPluginRepo.find({
      where: { calendar: { id: calendarId } },
    });
    const calConfigMap = new Map<string, (typeof calConfigs)[0]>(
      calConfigs.map((c) => [c.pluginId, c]),
    );

    const provisionedPlugins = await this.quotaService.getProvisionedPlugins(organizationId);
    const provisionedPluginIds = new Set(provisionedPlugins.map((p) => p.pluginId));

    const installCounts = await this.calPluginRepo
      .createQueryBuilder('c')
      .select('c.pluginId', 'pluginId')
      .addSelect('COUNT(*)', 'count')
      .groupBy('c.pluginId')
      .getRawMany();
    const countMap = new Map(
      installCounts.map((r: { pluginId: string; count: string }) => [r.pluginId, Number(r.count)]),
    );

    return allManifests
      .filter((manifest) => manifest.scopes.includes(PluginScope.CALENDAR))
      .map((manifest) => {
        const calConfig = calConfigMap.get(manifest.id);

        const isProvisioned =
          provisionedPluginIds.has(manifest.id) && orgConfigMap.has(manifest.id);

        return {
          manifest: this.pluginRegistry.getManifest(manifest.id, lang) ?? manifest,
          isProvisioned,
          isEnabled: !!calConfig?.isEnabled,
          config: calConfig?.config,
          installationCount: countMap.get(manifest.id) ?? 0,
        };
      });
  }

  async getPluginConfig(
    calendarId: string,
    pluginId: PluginIdEnum,
    options?: { resolveSchema?: boolean; lang?: string },
  ): Promise<PluginConfigDto> {
    const config = await this.calPluginRepo.findOne({
      where: { calendar: { id: calendarId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not installed for this calendar`);
    }

    const lang = options?.lang;
    const manifest = this.pluginRegistry.getManifest(pluginId, lang);

    const orgConfig = await this.orgPluginRepo.findOne({
      where: { pluginId },
      relations: ['organization'],
    });

    let resolvedManifest = manifest;
    if (options?.resolveSchema && manifest?.configSchema?.calendar) {
      resolvedManifest = await this.resolveSchemaOptions(
        manifest,
        'calendar',
        config.config,
        calendarId,
        orgConfig?.organization?.id,
      );
    }

    let isProvisioned = false;
    if (orgConfig?.organization?.id) {
      const quotaProvisioned = await this.quotaService.isPluginProvisioned(
        orgConfig.organization.id,
        pluginId,
      );
      isProvisioned = quotaProvisioned && !!orgConfig;
    }

    return {
      id: config.id,
      pluginId: config.pluginId,
      isProvisioned,
      isEnabled: config.isEnabled,
      config: config.config,
      manifest: resolvedManifest,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }

  async installPlugin(
    organizationId: string,
    calendarId: string,
    pluginId: PluginIdEnum,
    userId: string,
    dto?: InstallCalendarPluginDto,
    lang?: string,
  ): Promise<PluginConfigDto> {
    const manifest = this.pluginRegistry.getManifest(pluginId);
    if (!manifest) {
      throw new NotFoundException(`Plugin ${pluginId} not found`);
    }

    const hasCalScope = manifest.scopes.includes(PluginScope.CALENDAR);

    if (!hasCalScope) {
      throw new ForbiddenException(`Plugin ${pluginId} cannot be installed at calendar level`);
    }

    const isProvisioned = await this.quotaService.isPluginProvisioned(organizationId, pluginId);
    if (!isProvisioned) {
      throw new ForbiddenException(`Plugin ${pluginId} is not provisioned for this organization`);
    }

    const orgConfig = await this.orgPluginRepo.findOne({
      where: {
        organization: { id: organizationId },
        pluginId,
      },
    });

    if (!orgConfig) {
      throw new ForbiddenException(
        `Plugin ${pluginId} must be installed for the organization first`,
      );
    }

    const existing = await this.calPluginRepo.findOne({
      where: { calendar: { id: calendarId }, pluginId },
    });

    if (existing) {
      throw new ConflictException(`Plugin ${pluginId} is already installed for this calendar`);
    }

    if (dto?.config && Object.keys(dto.config).length > 0) {
      const calendarSchema = manifest.configSchema?.calendar;
      if (calendarSchema) {
        assertValidPluginConfig(calendarSchema, dto.config);
      }
    }

    const config = this.calPluginRepo.create({
      calendar: { id: calendarId },
      organizationPluginConfig: orgConfig,
      pluginId,
      config: dto?.config || {},
      isEnabled: true,
    });

    const saved = await this.calPluginRepo.save(config);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.PLUGIN.ADDED_TO_CALENDAR,
      resourceType: 'calendar_plugin_config',
      resourceId: saved.id,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, pluginId },
    });

    this.logger.log(`Plugin ${pluginId} installed on calendar ${calendarId}`);

    return {
      id: saved.id,
      pluginId: saved.pluginId,
      isProvisioned: true,
      isEnabled: saved.isEnabled,
      config: saved.config,
      manifest: this.pluginRegistry.getManifest(pluginId, lang) ?? manifest,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }

  async updatePlugin(
    calendarId: string,
    pluginId: PluginIdEnum,
    userId: string,
    dto: UpdateCalendarPluginDto,
    lang?: string,
  ): Promise<PluginConfigDto> {
    const config = await this.calPluginRepo.findOne({
      where: { calendar: { id: calendarId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not installed for this calendar`);
    }

    const changes: Record<string, { old: unknown; new: unknown }> = {};

    const manifest = this.pluginRegistry.getManifest(pluginId);

    if (dto.config !== undefined) {
      const calendarSchema = manifest?.configSchema?.calendar;
      if (calendarSchema) {
        assertValidPluginConfig(calendarSchema, dto.config);
      }
      changes.config = { old: config.config, new: dto.config };
      config.config = dto.config;
    }

    if (dto.isEnabled !== undefined) {
      changes.isEnabled = { old: config.isEnabled, new: dto.isEnabled };
      config.isEnabled = dto.isEnabled;
    }

    const saved = await this.calPluginRepo.save(config);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.PLUGIN.CONFIGURED,
        resourceType: 'calendar_plugin_config',
        resourceId: config.id,
        status: AuditStatus.SUCCESS,
        changes,
        metadata: { calendarId, pluginId },
      });
    }

    return {
      id: saved.id,
      pluginId: saved.pluginId,
      isProvisioned: true,
      isEnabled: saved.isEnabled,
      config: saved.config,
      manifest: this.pluginRegistry.getManifest(pluginId, lang) ?? manifest,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }

  async removePlugin(calendarId: string, pluginId: PluginIdEnum, userId: string): Promise<void> {
    const config = await this.calPluginRepo.findOne({
      where: { calendar: { id: calendarId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not installed for this calendar`);
    }

    await this.calPluginRepo.delete(config.id);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.PLUGIN.REMOVED_FROM_CALENDAR,
      resourceType: 'calendar_plugin_config',
      resourceId: config.id,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, pluginId },
    });

    this.logger.log(`Plugin ${pluginId} removed from calendar ${calendarId}`);
  }

  private async resolveSchemaOptions(
    manifest: PluginManifest,
    scope: 'organization' | 'calendar',
    currentConfig: Record<string, unknown>,
    calendarId?: string,
    organizationId?: string,
  ): Promise<PluginManifest> {
    const schema = manifest.configSchema?.[scope];
    if (!schema) return manifest;

    const plugin = this.pluginRegistry.getPlugin(manifest.id);
    if (!plugin) return manifest;

    const resolvedSchema = JSON.parse(JSON.stringify(schema)) as Record<string, ConfigField>;

    const ctx = this.pluginContextFactory.create({
      pluginId: manifest.id as PluginIdEnum,
      organizationId: organizationId || '',
      calendarId,
      config: currentConfig,
    });

    for (const [fieldKey, field] of Object.entries(resolvedSchema)) {
      if (field.dynamicOptions && isDynamicOptionsProvider(plugin.instance)) {
        const depsOk =
          !field.dynamicOptions.dependsOn?.length ||
          field.dynamicOptions.dependsOn.every((dep) => {
            const depField = resolvedSchema[dep];
            if (depField?.type === 'oauth') {
              const oauthStatusInConfig = currentConfig[dep] as { connected?: boolean } | undefined;
              return oauthStatusInConfig?.connected === true;
            }
            return currentConfig[dep] !== undefined && currentConfig[dep] !== '';
          });

        if (depsOk) {
          try {
            field.options = await plugin.instance.getDynamicOptions(field.dynamicOptions.type, ctx);
          } catch (error) {
            this.logger.warn(`Failed to resolve options for ${fieldKey}`, error);
            field.options = [];
          }
        }
      }

      if (
        field.type === 'oauth' &&
        field.oauthProvider &&
        calendarId &&
        isOAuthStatusProvider(plugin.instance)
      ) {
        try {
          field.oauthStatus = await plugin.instance.getOAuthStatus(ctx, field.oauthProvider);
        } catch (error) {
          this.logger.warn(`Failed to resolve OAuth status for ${fieldKey}`, error);
          field.oauthStatus = { connected: false };
        }
      }
    }

    return {
      ...manifest,
      configSchema: {
        ...manifest.configSchema,
        [scope]: resolvedSchema,
      },
    };
  }

  async getInternalData(
    calendarId: string,
    pluginId: PluginIdEnum,
  ): Promise<Record<string, unknown>> {
    const config = await this.calPluginRepo.findOne({
      where: { calendar: { id: calendarId }, pluginId },
      select: ['id', 'internalData'],
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not installed for this calendar`);
    }

    return config.internalData || {};
  }

  async updateInternalData(
    calendarId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ): Promise<void> {
    const config = await this.calPluginRepo.findOne({
      where: { calendar: { id: calendarId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not installed for this calendar`);
    }

    config.internalData = {
      ...(config.internalData || {}),
      ...data,
    };

    await this.calPluginRepo.save(config);

    this.logger.debug(`Internal data updated for plugin ${pluginId} on calendar ${calendarId}`);
  }

  async setInternalData(
    calendarId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ): Promise<void> {
    const config = await this.calPluginRepo.findOne({
      where: { calendar: { id: calendarId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not installed for this calendar`);
    }

    config.internalData = data;

    await this.calPluginRepo.save(config);

    this.logger.debug(`Internal data set for plugin ${pluginId} on calendar ${calendarId}`);
  }

  async clearInternalData(calendarId: string, pluginId: PluginIdEnum): Promise<void> {
    await this.setInternalData(calendarId, pluginId, {});
  }
}
