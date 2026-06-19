import {
  ConflictException,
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
import { PluginIdEnum } from '../../plugins/constants/plugin.constants';
import { OrganizationPluginsService } from '../../plugins/services/organization-plugins.service';
import { Membership } from '../../memberships/entities/membership.entity';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { Form } from '../../forms/entities/form.entity';
import { OrganizationQuota } from '../entities/organization-quota.entity';
import { OrganizationQuotaPlugin } from '../entities/organization-quota-plugin.entity';
import { CreateQuotaDto } from '../dto/create-quota.dto';
import { UpdateQuotaDto } from '../dto/update-quota.dto';
import { AddPluginQuotaDto } from '../dto/add-plugin-quota.dto';
import { UpdatePluginQuotaDto } from '../dto/update-plugin-quota.dto';

@Injectable()
export class OrganizationQuotaService {
  private readonly logger = new Logger(OrganizationQuotaService.name);

  constructor(
    @InjectRepository(OrganizationQuota)
    private readonly quotaRepo: Repository<OrganizationQuota>,
    @InjectRepository(OrganizationQuotaPlugin)
    private readonly pluginQuotaRepo: Repository<OrganizationQuotaPlugin>,
    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,
    @InjectRepository(Calendar)
    private readonly calendarRepo: Repository<Calendar>,
    @InjectRepository(Form)
    private readonly formRepo: Repository<Form>,
    private readonly auditService: AuditService,
    @Inject(forwardRef(() => OrganizationPluginsService))
    private readonly orgPluginsService: OrganizationPluginsService,
  ) {}

  async createQuota(
    organizationId: string,
    dto: CreateQuotaDto,
    adminUserId: string,
  ): Promise<OrganizationQuota> {
    const existing = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (existing) {
      throw new ConflictException('Quota already exists for this organization');
    }

    const quota = this.quotaRepo.create({
      organization: { id: organizationId },
      maxUsers: dto.maxUsers ?? 10,
      maxCalendars: dto.maxCalendars ?? 5,
      maxForms: dto.maxForms ?? 5,
      isActive: dto.isActive ?? true,
      apiKeysEnabled: dto.apiKeysEnabled ?? false,
    });

    const saved = await this.quotaRepo.save(quota);

    this.auditService.log({
      actorId: adminUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.QUOTA.CREATED,
      resourceType: 'organization_quota',
      resourceId: saved.id,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId },
    });

    this.logger.log(`Quota created for organization ${organizationId}`);

    return saved;
  }

  async getQuota(organizationId: string): Promise<OrganizationQuota | null> {
    return this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
      relations: ['plugins'],
    });
  }

  async updateQuota(
    organizationId: string,
    dto: UpdateQuotaDto,
    adminUserId: string,
  ): Promise<OrganizationQuota> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
      relations: ['plugins'],
    });

    if (!quota) {
      throw new NotFoundException('Quota not found for this organization');
    }

    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.maxUsers !== undefined && dto.maxUsers !== quota.maxUsers) {
      changes.maxUsers = { old: quota.maxUsers, new: dto.maxUsers };
      quota.maxUsers = dto.maxUsers;
    }

    if (dto.maxCalendars !== undefined && dto.maxCalendars !== quota.maxCalendars) {
      changes.maxCalendars = { old: quota.maxCalendars, new: dto.maxCalendars };
      quota.maxCalendars = dto.maxCalendars;
    }

    if (dto.maxForms !== undefined && dto.maxForms !== quota.maxForms) {
      changes.maxForms = { old: quota.maxForms, new: dto.maxForms };
      quota.maxForms = dto.maxForms;
    }

    if (dto.isActive !== undefined && dto.isActive !== quota.isActive) {
      changes.isActive = { old: quota.isActive, new: dto.isActive };
      quota.isActive = dto.isActive;
    }

    if (dto.apiKeysEnabled !== undefined && dto.apiKeysEnabled !== quota.apiKeysEnabled) {
      changes.apiKeysEnabled = { old: quota.apiKeysEnabled, new: dto.apiKeysEnabled };
      quota.apiKeysEnabled = dto.apiKeysEnabled;
    }

    const saved = await this.quotaRepo.save(quota);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: adminUserId,
        actorType: ActorType.USER,
        eventType: EventTypes.QUOTA.UPDATED,
        resourceType: 'organization_quota',
        resourceId: saved.id,
        status: AuditStatus.SUCCESS,
        changes,
        metadata: { organizationId },
      });
    }

    this.logger.log(`Quota updated for organization ${organizationId}`);

    return saved;
  }

  async deleteQuota(organizationId: string, adminUserId: string): Promise<void> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
      relations: ['plugins'],
    });

    if (!quota) {
      throw new NotFoundException('Quota not found for this organization');
    }

    for (const plugin of quota.plugins || []) {
      try {
        await this.orgPluginsService.uninstallPlugin(organizationId, plugin.pluginId, adminUserId);
      } catch (error) {
        if (error instanceof NotFoundException) {
          continue;
        }
        throw error;
      }
    }

    await this.quotaRepo.remove(quota);

    this.auditService.log({
      actorId: adminUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.QUOTA.DELETED,
      resourceType: 'organization_quota',
      resourceId: quota.id,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId },
    });

    this.logger.log(`Quota deleted for organization ${organizationId}`);
  }

  async addPluginQuota(
    organizationId: string,
    dto: AddPluginQuotaDto,
    adminUserId: string,
  ): Promise<OrganizationQuotaPlugin> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (!quota) {
      throw new NotFoundException('Quota not found for this organization. Create quota first.');
    }

    const existing = await this.pluginQuotaRepo.findOne({
      where: {
        organizationQuota: { id: quota.id },
        pluginId: dto.pluginId,
      },
    });

    if (existing) {
      throw new ConflictException(
        `Plugin ${dto.pluginId} is already provisioned for this organization`,
      );
    }

    const pluginQuota = this.pluginQuotaRepo.create({
      organizationQuota: { id: quota.id },
      pluginId: dto.pluginId,
      isProvisioned: dto.isProvisioned ?? true,
      provisionedAt: new Date(),
    });

    const saved = await this.pluginQuotaRepo.save(pluginQuota);

    this.auditService.log({
      actorId: adminUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.QUOTA.PLUGIN_ADDED,
      resourceType: 'organization_quota_plugin',
      resourceId: saved.id,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId, pluginId: dto.pluginId },
    });

    this.logger.log(`Plugin ${dto.pluginId} added to quota for organization ${organizationId}`);

    return saved;
  }

  async updatePluginQuota(
    organizationId: string,
    pluginId: PluginIdEnum,
    dto: UpdatePluginQuotaDto,
    adminUserId: string,
  ): Promise<OrganizationQuotaPlugin> {
    const pluginQuota = await this.findPluginQuota(organizationId, pluginId);

    if (!pluginQuota) {
      throw new NotFoundException(`Plugin ${pluginId} not provisioned for this organization`);
    }

    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.isProvisioned !== undefined && dto.isProvisioned !== pluginQuota.isProvisioned) {
      changes.isProvisioned = { old: pluginQuota.isProvisioned, new: dto.isProvisioned };
      pluginQuota.isProvisioned = dto.isProvisioned;
    }

    const saved = await this.pluginQuotaRepo.save(pluginQuota);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: adminUserId,
        actorType: ActorType.USER,
        eventType: EventTypes.QUOTA.PLUGIN_UPDATED,
        resourceType: 'organization_quota_plugin',
        resourceId: saved.id,
        status: AuditStatus.SUCCESS,
        changes,
        metadata: { organizationId, pluginId },
      });
    }

    this.logger.log(`Plugin ${pluginId} quota updated for organization ${organizationId}`);

    return saved;
  }

  async updatePluginQuotaById(
    organizationId: string,
    pluginQuotaId: string,
    dto: UpdatePluginQuotaDto,
    adminUserId: string,
  ): Promise<OrganizationQuotaPlugin> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (!quota) {
      throw new NotFoundException('Quota not found for this organization');
    }

    const pluginQuota = await this.pluginQuotaRepo.findOne({
      where: {
        id: pluginQuotaId,
        organizationQuota: { id: quota.id },
      },
    });

    if (!pluginQuota) {
      throw new NotFoundException(`Plugin quota with id ${pluginQuotaId} not found`);
    }

    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.isProvisioned !== undefined && dto.isProvisioned !== pluginQuota.isProvisioned) {
      changes.isProvisioned = { old: pluginQuota.isProvisioned, new: dto.isProvisioned };
      pluginQuota.isProvisioned = dto.isProvisioned;
    }

    const saved = await this.pluginQuotaRepo.save(pluginQuota);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: adminUserId,
        actorType: ActorType.USER,
        eventType: EventTypes.QUOTA.PLUGIN_UPDATED,
        resourceType: 'organization_quota_plugin',
        resourceId: saved.id,
        status: AuditStatus.SUCCESS,
        changes,
        metadata: { organizationId, pluginId: pluginQuota.pluginId },
      });
    }

    this.logger.log(`Plugin quota ${pluginQuotaId} updated for organization ${organizationId}`);

    return saved;
  }

  async removePluginQuotaById(
    organizationId: string,
    pluginQuotaId: string,
    adminUserId: string,
  ): Promise<void> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (!quota) {
      throw new NotFoundException('Quota not found for this organization');
    }

    const pluginQuota = await this.pluginQuotaRepo.findOne({
      where: {
        id: pluginQuotaId,
        organizationQuota: { id: quota.id },
      },
    });

    if (!pluginQuota) {
      throw new NotFoundException(`Plugin quota with id ${pluginQuotaId} not found`);
    }

    const pluginId = pluginQuota.pluginId;

    try {
      await this.orgPluginsService.uninstallPlugin(organizationId, pluginId, adminUserId);
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }
    }

    await this.pluginQuotaRepo.remove(pluginQuota);

    this.auditService.log({
      actorId: adminUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.QUOTA.PLUGIN_REMOVED,
      resourceType: 'organization_quota_plugin',
      resourceId: pluginQuotaId,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId, pluginId },
    });

    this.logger.log(`Plugin ${pluginId} removed from quota for organization ${organizationId}`);
  }

  async isPluginProvisioned(organizationId: string, pluginId: PluginIdEnum): Promise<boolean> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (!quota || !quota.isActive) {
      return false;
    }

    const pluginQuota = await this.pluginQuotaRepo.findOne({
      where: {
        organizationQuota: { id: quota.id },
        pluginId,
      },
    });

    return !(!pluginQuota || !pluginQuota.isProvisioned);
  }

  async getProvisionedPlugins(organizationId: string): Promise<OrganizationQuotaPlugin[]> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
      relations: ['plugins'],
    });

    if (!quota || !quota.isActive) {
      return [];
    }

    return (quota.plugins || []).filter((p) => p.isProvisioned);
  }

  async canAddUser(organizationId: string): Promise<boolean> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (!quota || !quota.isActive) {
      return false;
    }

    const memberCount = await this.membershipRepo.count({
      where: { organization: { id: organizationId } },
    });

    return memberCount < quota.maxUsers;
  }

  async canAddCalendar(organizationId: string): Promise<boolean> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (!quota || !quota.isActive) {
      return false;
    }

    const calendarCount = await this.calendarRepo.count({
      where: { organization: { id: organizationId } },
    });

    return calendarCount < quota.maxCalendars;
  }

  async canAddForm(organizationId: string): Promise<boolean> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (!quota || !quota.isActive) {
      return false;
    }

    const formCount = await this.formRepo.count({
      where: { organization: { id: organizationId } },
    });

    return formCount < quota.maxForms;
  }

  async canManageApiKeys(organizationId: string): Promise<boolean> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    return !!quota && quota.isActive && quota.apiKeysEnabled;
  }

  private async findPluginQuota(
    organizationId: string,
    pluginId: PluginIdEnum,
  ): Promise<OrganizationQuotaPlugin | null> {
    const quota = await this.quotaRepo.findOne({
      where: { organization: { id: organizationId } },
    });

    if (!quota) {
      return null;
    }

    return this.pluginQuotaRepo.findOne({
      where: {
        organizationQuota: { id: quota.id },
        pluginId,
      },
    });
  }
}
