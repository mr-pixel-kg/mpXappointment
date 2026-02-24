import {
  ConflictException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { OrganizationQuotaService } from '../../organizations/services/organization-quota.service';
import { ConfigureOrgPluginDto } from '../dto/configure-org-plugin.dto';
import type { PluginListItemDto, PluginConfigDto } from '../dto/plugin-response.dto';
import { OrganizationPluginConfig } from '../entities/organization-plugin-config.entity';
import { PluginRegistryService } from '../infrastructure/services/plugin-registry.service';
import { CalendarPluginConfig } from '../entities/calendar-plugin-config.entity';
import { PluginIdEnum } from '../constants/plugin.constants';
import { assertValidPluginConfig } from '../infrastructure/utils/plugin-config.validator';

@Injectable()
export class OrganizationPluginsService {
  private readonly logger = new Logger(OrganizationPluginsService.name);

  constructor(
    @InjectRepository(OrganizationPluginConfig)
    private readonly orgPluginRepo: Repository<OrganizationPluginConfig>,
    @InjectRepository(CalendarPluginConfig)
    private readonly calPluginRepo: Repository<CalendarPluginConfig>,
    private readonly pluginRegistry: PluginRegistryService,
    private readonly auditService: AuditService,
    @Inject(forwardRef(() => OrganizationQuotaService))
    private readonly quotaService: OrganizationQuotaService,
  ) {}

  async getPlugins(organizationId: string, lang?: string): Promise<PluginListItemDto[]> {
    const allManifests = this.pluginRegistry.getAllManifests();
    const orgConfigs = await this.orgPluginRepo.find({
      where: { organization: { id: organizationId } },
    });

    const configMap = new Map(orgConfigs.map((c) => [c.pluginId, c]));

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

    return allManifests.map((manifest) => {
      const config = configMap.get(manifest.id);
      const isProvisioned = provisionedPluginIds.has(manifest.id);
      return {
        manifest: this.pluginRegistry.getManifest(manifest.id, lang) ?? manifest,
        isProvisioned,
        isEnabled: config?.isEnabled ?? false,
        config: config?.config,
        installationCount: countMap.get(manifest.id) ?? 0,
      };
    });
  }

  async getPluginConfig(
    organizationId: string,
    pluginId: PluginIdEnum,
    lang?: string,
  ): Promise<PluginConfigDto> {
    const config = await this.orgPluginRepo.findOne({
      where: { organization: { id: organizationId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not configured for this organization`);
    }

    const manifest = this.pluginRegistry.getManifest(pluginId);
    const isProvisioned = await this.quotaService.isPluginProvisioned(organizationId, pluginId);

    return {
      id: config.id,
      pluginId: config.pluginId,
      isProvisioned,
      isEnabled: config.isEnabled,
      config: config.config,
      manifest: this.pluginRegistry.getManifest(pluginId, lang) ?? manifest,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }

  async installPlugin(
    organizationId: string,
    pluginId: PluginIdEnum,
    userId: string,
    lang?: string,
  ): Promise<PluginConfigDto> {
    const manifest = this.pluginRegistry.getManifest(pluginId);
    if (!manifest) {
      throw new NotFoundException(`Plugin ${pluginId} not found`);
    }

    const isProvisioned = await this.quotaService.isPluginProvisioned(organizationId, pluginId);
    if (!isProvisioned) {
      throw new ForbiddenException('Plugin is not provisioned for this organization');
    }

    const existing = await this.orgPluginRepo.findOne({
      where: { organization: { id: organizationId }, pluginId },
    });

    if (existing) {
      throw new ConflictException('Plugin is already installed for this organization');
    }

    const config = this.orgPluginRepo.create({
      organization: { id: organizationId },
      pluginId,
      isEnabled: true,
      config: {},
    });
    const saved = await this.orgPluginRepo.save(config);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.PLUGIN.CONFIGURED,
      resourceType: 'organization_plugin_config',
      resourceId: saved.id,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId, pluginId },
    });

    this.logger.log(`Plugin ${pluginId} installed for org ${organizationId}`);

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

  async uninstallPlugin(
    organizationId: string,
    pluginId: PluginIdEnum,
    userId: string,
  ): Promise<void> {
    const orgConfig = await this.orgPluginRepo.findOne({
      where: { organization: { id: organizationId }, pluginId },
    });

    if (!orgConfig) {
      throw new NotFoundException(`Plugin ${pluginId} not installed for this organization`);
    }

    const orgConfigId = orgConfig.id;

    const queryRunner = this.orgPluginRepo.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const calendarConfigs = await queryRunner.manager.find(CalendarPluginConfig, {
        where: { organizationPluginConfig: { id: orgConfigId } },
        relations: ['calendar'],
      });

      if (calendarConfigs.length > 0) {
        await queryRunner.manager.delete(CalendarPluginConfig, {
          organizationPluginConfig: { id: orgConfigId },
        });
      }

      await queryRunner.manager.delete(OrganizationPluginConfig, orgConfigId);

      await queryRunner.commitTransaction();

      for (const calConfig of calendarConfigs) {
        this.auditService.log({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.PLUGIN.REMOVED_FROM_CALENDAR,
          resourceType: 'calendar_plugin_config',
          resourceId: calConfig.id,
          status: AuditStatus.SUCCESS,
          metadata: {
            calendarId: calConfig.calendar.id,
            pluginId,
            organizationId,
            source: 'organization_uninstall',
          },
        });
      }

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.PLUGIN.CONFIGURED,
        resourceType: 'organization_plugin_config',
        resourceId: orgConfigId,
        status: AuditStatus.SUCCESS,
        metadata: { organizationId, pluginId },
      });

      this.logger.log(
        `Plugin ${pluginId} uninstalled for org ${organizationId} — deleted ${calendarConfigs.length} calendar plugin configs`,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async updatePlugin(
    organizationId: string,
    pluginId: PluginIdEnum,
    userId: string,
    dto: ConfigureOrgPluginDto,
    lang?: string,
  ): Promise<PluginConfigDto> {
    const config = await this.orgPluginRepo.findOne({
      where: { organization: { id: organizationId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not installed for this organization`);
    }

    const isProvisioned = await this.quotaService.isPluginProvisioned(organizationId, pluginId);
    if (!isProvisioned) {
      throw new ForbiddenException('Plugin is not provisioned for this organization');
    }

    const manifest = this.pluginRegistry.getManifest(pluginId);
    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.config !== undefined) {
      const orgSchema = manifest?.configSchema?.organization;
      if (orgSchema) {
        assertValidPluginConfig(orgSchema, dto.config);
      }
      changes.config = { old: config.config, new: dto.config };
      config.config = dto.config;
    }

    if (dto.isEnabled !== undefined) {
      changes.isEnabled = { old: config.isEnabled, new: dto.isEnabled };
      config.isEnabled = dto.isEnabled;
    }

    const saved = await this.orgPluginRepo.save(config);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.PLUGIN.CONFIGURED,
        resourceType: 'organization_plugin_config',
        resourceId: config.id,
        status: AuditStatus.SUCCESS,
        changes,
        metadata: { organizationId, pluginId },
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

  async getInternalData(
    organizationId: string,
    pluginId: PluginIdEnum,
  ): Promise<Record<string, unknown>> {
    const config = await this.orgPluginRepo.findOne({
      where: { organization: { id: organizationId }, pluginId },
      select: ['id', 'internalData'],
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not configured for this organization`);
    }

    return config.internalData || {};
  }

  async updateInternalData(
    organizationId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ): Promise<void> {
    const config = await this.orgPluginRepo.findOne({
      where: { organization: { id: organizationId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not configured for this organization`);
    }

    config.internalData = {
      ...(config.internalData || {}),
      ...data,
    };

    await this.orgPluginRepo.save(config);

    this.logger.debug(
      `Internal data updated for plugin ${pluginId} on organization ${organizationId}`,
    );
  }

  async setInternalData(
    organizationId: string,
    pluginId: PluginIdEnum,
    data: Record<string, unknown>,
  ): Promise<void> {
    const config = await this.orgPluginRepo.findOne({
      where: { organization: { id: organizationId }, pluginId },
    });

    if (!config) {
      throw new NotFoundException(`Plugin ${pluginId} not configured for this organization`);
    }

    config.internalData = data;

    await this.orgPluginRepo.save(config);

    this.logger.debug(`Internal data set for plugin ${pluginId} on organization ${organizationId}`);
  }

  async clearInternalData(organizationId: string, pluginId: PluginIdEnum): Promise<void> {
    await this.setInternalData(organizationId, pluginId, {});
  }
}
