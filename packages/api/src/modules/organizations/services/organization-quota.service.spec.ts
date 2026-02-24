import { ConflictException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { createMockRepository, type MockRepository } from '../../../test/mocks';
import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { PluginIdEnum } from '../../plugins/constants/plugin.constants';
import { Membership } from '../../memberships/entities/membership.entity';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { Form } from '../../forms/entities/form.entity';
import { OrganizationQuota } from '../entities/organization-quota.entity';
import { OrganizationQuotaPlugin } from '../entities/organization-quota-plugin.entity';
import { OrganizationPluginsService } from '../../plugins/services/organization-plugins.service';
import { OrganizationQuotaService } from './organization-quota.service';

jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

describe('OrganizationQuotaService', () => {
  let service: OrganizationQuotaService;
  let quotaRepo: MockRepository<OrganizationQuota>;
  let pluginQuotaRepo: MockRepository<OrganizationQuotaPlugin>;
  let membershipRepo: MockRepository<Membership>;
  let calendarRepo: MockRepository<Calendar>;
  let formRepo: MockRepository<Form>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockOrgPluginsService: jest.Mocked<Pick<OrganizationPluginsService, 'uninstallPlugin'>>;

  const orgId = 'org-1';
  const adminUserId = 'admin-1';

  const createQuota = (overrides: Partial<OrganizationQuota> = {}): OrganizationQuota =>
    ({
      id: 'quota-1',
      organization: { id: orgId },
      maxUsers: 10,
      maxCalendars: 5,
      maxForms: 5,
      isActive: true,
      plugins: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    }) as OrganizationQuota;

  const createPluginQuota = (
    overrides: Partial<OrganizationQuotaPlugin> = {},
  ): OrganizationQuotaPlugin =>
    ({
      id: 'plugin-quota-1',
      organizationQuota: { id: 'quota-1' },
      pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
      isProvisioned: true,
      provisionedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    }) as OrganizationQuotaPlugin;

  beforeEach(async () => {
    quotaRepo = createMockRepository<OrganizationQuota>();
    pluginQuotaRepo = createMockRepository<OrganizationQuotaPlugin>();
    membershipRepo = createMockRepository<Membership>();
    calendarRepo = createMockRepository<Calendar>();
    formRepo = createMockRepository<Form>();

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockOrgPluginsService = {
      uninstallPlugin: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrganizationQuotaService,
        { provide: getRepositoryToken(OrganizationQuota), useValue: quotaRepo },
        { provide: getRepositoryToken(OrganizationQuotaPlugin), useValue: pluginQuotaRepo },
        { provide: getRepositoryToken(Membership), useValue: membershipRepo },
        { provide: getRepositoryToken(Calendar), useValue: calendarRepo },
        { provide: getRepositoryToken(Form), useValue: formRepo },
        { provide: AuditService, useValue: mockAuditService },
        { provide: OrganizationPluginsService, useValue: mockOrgPluginsService },
      ],
    }).compile();

    service = module.get<OrganizationQuotaService>(OrganizationQuotaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createQuota', () => {
    it('should create a quota and log audit', async () => {
      const savedQuota = createQuota();

      quotaRepo.findOne!.mockResolvedValue(null);
      quotaRepo.create!.mockReturnValue(savedQuota);
      quotaRepo.save!.mockResolvedValue(savedQuota);

      const result = await service.createQuota(orgId, {}, adminUserId);

      expect(result).toEqual(savedQuota);
      expect(quotaRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          organization: { id: orgId },
          maxUsers: 10,
          maxCalendars: 5,
          isActive: true,
        }),
      );
      expect(quotaRepo.save).toHaveBeenCalledWith(savedQuota);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: adminUserId,
          actorType: ActorType.USER,
          eventType: EventTypes.QUOTA.CREATED,
          resourceType: 'organization_quota',
          resourceId: savedQuota.id,
          status: AuditStatus.SUCCESS,
          metadata: { organizationId: orgId },
        }),
      );
    });

    it('should throw ConflictException if quota already exists', async () => {
      quotaRepo.findOne!.mockResolvedValue(createQuota());

      await expect(service.createQuota(orgId, {}, adminUserId)).rejects.toThrow(
        new ConflictException('Quota already exists for this organization'),
      );

      expect(quotaRepo.save).not.toHaveBeenCalled();
    });

    it('should use custom values from dto', async () => {
      const dto = { maxUsers: 50, maxCalendars: 20, isActive: false };
      const savedQuota = createQuota({ maxUsers: 50, maxCalendars: 20, isActive: false });

      quotaRepo.findOne!.mockResolvedValue(null);
      quotaRepo.create!.mockReturnValue(savedQuota);
      quotaRepo.save!.mockResolvedValue(savedQuota);

      const result = await service.createQuota(orgId, dto, adminUserId);

      expect(result.maxUsers).toBe(50);
      expect(result.maxCalendars).toBe(20);
      expect(result.isActive).toBe(false);
      expect(quotaRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          maxUsers: 50,
          maxCalendars: 20,
          isActive: false,
        }),
      );
    });
  });

  describe('getQuota', () => {
    it('should return quota with plugins relation', async () => {
      const quota = createQuota({ plugins: [createPluginQuota()] });
      quotaRepo.findOne!.mockResolvedValue(quota);

      const result = await service.getQuota(orgId);

      expect(result).toEqual(quota);
      expect(result!.plugins).toHaveLength(1);
      expect(quotaRepo.findOne).toHaveBeenCalledWith({
        where: { organization: { id: orgId } },
        relations: ['plugins'],
      });
    });

    it('should return null when quota not found', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      const result = await service.getQuota(orgId);

      expect(result).toBeNull();
    });
  });

  describe('updateQuota', () => {
    it('should update quota fields and log audit with changes', async () => {
      const existingQuota = createQuota({ maxUsers: 10, maxCalendars: 5 });
      const updatedQuota = createQuota({ maxUsers: 20, maxCalendars: 15 });

      quotaRepo.findOne!.mockResolvedValue(existingQuota);
      quotaRepo.save!.mockResolvedValue(updatedQuota);

      const result = await service.updateQuota(
        orgId,
        { maxUsers: 20, maxCalendars: 15 },
        adminUserId,
      );

      expect(result).toEqual(updatedQuota);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: adminUserId,
          actorType: ActorType.USER,
          eventType: EventTypes.QUOTA.UPDATED,
          resourceType: 'organization_quota',
          status: AuditStatus.SUCCESS,
          changes: {
            maxUsers: { old: 10, new: 20 },
            maxCalendars: { old: 5, new: 15 },
          },
          metadata: { organizationId: orgId },
        }),
      );
    });

    it('should throw NotFoundException when quota not found', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      await expect(service.updateQuota(orgId, { maxUsers: 20 }, adminUserId)).rejects.toThrow(
        new NotFoundException('Quota not found for this organization'),
      );
    });

    it('should not log audit when no changes are detected', async () => {
      const existingQuota = createQuota({ maxUsers: 10, maxCalendars: 5 });

      quotaRepo.findOne!.mockResolvedValue(existingQuota);
      quotaRepo.save!.mockResolvedValue(existingQuota);

      await service.updateQuota(orgId, { maxUsers: 10, maxCalendars: 5 }, adminUserId);

      expect(mockAuditService.log).not.toHaveBeenCalled();
    });

    it('should handle isActive toggle and log the change', async () => {
      const existingQuota = createQuota({ isActive: true });

      quotaRepo.findOne!.mockResolvedValue(existingQuota);
      quotaRepo.save!.mockResolvedValue({ ...existingQuota, isActive: false });

      await service.updateQuota(orgId, { isActive: false }, adminUserId);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          changes: {
            isActive: { old: true, new: false },
          },
        }),
      );
    });
  });

  describe('deleteQuota', () => {
    it('should delete quota and log audit', async () => {
      const quota = createQuota();
      quotaRepo.findOne!.mockResolvedValue(quota);
      quotaRepo.remove!.mockResolvedValue(quota);

      await service.deleteQuota(orgId, adminUserId);

      expect(quotaRepo.remove).toHaveBeenCalledWith(quota);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: adminUserId,
          actorType: ActorType.USER,
          eventType: EventTypes.QUOTA.DELETED,
          resourceType: 'organization_quota',
          resourceId: quota.id,
          status: AuditStatus.SUCCESS,
          metadata: { organizationId: orgId },
        }),
      );
    });

    it('should throw NotFoundException when quota not found', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      await expect(service.deleteQuota(orgId, adminUserId)).rejects.toThrow(
        new NotFoundException('Quota not found for this organization'),
      );

      expect(quotaRepo.remove).not.toHaveBeenCalled();
    });
  });

  describe('addPluginQuota', () => {
    it('should add plugin quota and log audit', async () => {
      const quota = createQuota();
      const savedPlugin = createPluginQuota();

      quotaRepo.findOne!.mockResolvedValue(quota);
      pluginQuotaRepo.findOne!.mockResolvedValue(null);
      pluginQuotaRepo.create!.mockReturnValue(savedPlugin);
      pluginQuotaRepo.save!.mockResolvedValue(savedPlugin);

      const result = await service.addPluginQuota(
        orgId,
        { pluginId: PluginIdEnum.MICROSOFT_CALENDAR },
        adminUserId,
      );

      expect(result).toEqual(savedPlugin);
      expect(pluginQuotaRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationQuota: { id: quota.id },
          pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
          isProvisioned: true,
        }),
      );
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: adminUserId,
          actorType: ActorType.USER,
          eventType: EventTypes.QUOTA.PLUGIN_ADDED,
          resourceType: 'organization_quota_plugin',
          resourceId: savedPlugin.id,
          status: AuditStatus.SUCCESS,
          metadata: { organizationId: orgId, pluginId: PluginIdEnum.MICROSOFT_CALENDAR },
        }),
      );
    });

    it('should throw NotFoundException when quota does not exist', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.addPluginQuota(orgId, { pluginId: PluginIdEnum.MICROSOFT_CALENDAR }, adminUserId),
      ).rejects.toThrow(
        new NotFoundException('Quota not found for this organization. Create quota first.'),
      );

      expect(pluginQuotaRepo.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when plugin is already provisioned', async () => {
      const quota = createQuota();
      const existingPlugin = createPluginQuota();

      quotaRepo.findOne!.mockResolvedValue(quota);
      pluginQuotaRepo.findOne!.mockResolvedValue(existingPlugin);

      await expect(
        service.addPluginQuota(orgId, { pluginId: PluginIdEnum.MICROSOFT_CALENDAR }, adminUserId),
      ).rejects.toThrow(
        new ConflictException(
          `Plugin ${PluginIdEnum.MICROSOFT_CALENDAR} is already provisioned for this organization`,
        ),
      );

      expect(pluginQuotaRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('updatePluginQuota', () => {
    it('should update plugin quota and log audit with changes', async () => {
      const quota = createQuota();
      const pluginQuota = createPluginQuota({ isProvisioned: true });
      const updatedPlugin = createPluginQuota({ isProvisioned: false });

      quotaRepo.findOne!.mockResolvedValue(quota);
      pluginQuotaRepo.findOne!.mockResolvedValue(pluginQuota);
      pluginQuotaRepo.save!.mockResolvedValue(updatedPlugin);

      const result = await service.updatePluginQuota(
        orgId,
        PluginIdEnum.MICROSOFT_CALENDAR,
        { isProvisioned: false },
        adminUserId,
      );

      expect(result).toEqual(updatedPlugin);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: adminUserId,
          actorType: ActorType.USER,
          eventType: EventTypes.QUOTA.PLUGIN_UPDATED,
          resourceType: 'organization_quota_plugin',
          status: AuditStatus.SUCCESS,
          changes: {
            isProvisioned: { old: true, new: false },
          },
          metadata: { organizationId: orgId, pluginId: PluginIdEnum.MICROSOFT_CALENDAR },
        }),
      );
    });

    it('should throw NotFoundException when plugin not provisioned', async () => {
      quotaRepo.findOne!.mockResolvedValue(createQuota());
      pluginQuotaRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.updatePluginQuota(
          orgId,
          PluginIdEnum.MICROSOFT_CALENDAR,
          { isProvisioned: false },
          adminUserId,
        ),
      ).rejects.toThrow(
        new NotFoundException(
          `Plugin ${PluginIdEnum.MICROSOFT_CALENDAR} not provisioned for this organization`,
        ),
      );
    });

    it('should not log audit when no changes are detected', async () => {
      const quota = createQuota();
      const pluginQuota = createPluginQuota({ isProvisioned: true });

      quotaRepo.findOne!.mockResolvedValue(quota);
      pluginQuotaRepo.findOne!.mockResolvedValue(pluginQuota);
      pluginQuotaRepo.save!.mockResolvedValue(pluginQuota);

      await service.updatePluginQuota(
        orgId,
        PluginIdEnum.MICROSOFT_CALENDAR,
        { isProvisioned: true },
        adminUserId,
      );

      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('removePluginQuotaById', () => {
    it('should remove plugin quota and log audit', async () => {
      const quota = createQuota();
      const pluginQuota = createPluginQuota({ id: 'pq-1' });

      quotaRepo.findOne!.mockResolvedValue(quota);
      pluginQuotaRepo.findOne!.mockResolvedValue(pluginQuota);
      pluginQuotaRepo.remove!.mockResolvedValue(pluginQuota);

      await service.removePluginQuotaById(orgId, 'pq-1', adminUserId);

      expect(pluginQuotaRepo.remove).toHaveBeenCalledWith(pluginQuota);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: adminUserId,
          actorType: ActorType.USER,
          eventType: EventTypes.QUOTA.PLUGIN_REMOVED,
          resourceType: 'organization_quota_plugin',
          resourceId: 'pq-1',
          status: AuditStatus.SUCCESS,
          metadata: {
            organizationId: orgId,
            pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
          },
        }),
      );
    });

    it('should throw NotFoundException when quota not found', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      await expect(service.removePluginQuotaById(orgId, 'pq-1', adminUserId)).rejects.toThrow(
        new NotFoundException('Quota not found for this organization'),
      );

      expect(pluginQuotaRepo.remove).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when plugin quota not found', async () => {
      const quota = createQuota();

      quotaRepo.findOne!.mockResolvedValue(quota);
      pluginQuotaRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.removePluginQuotaById(orgId, 'nonexistent', adminUserId),
      ).rejects.toThrow(new NotFoundException('Plugin quota with id nonexistent not found'));

      expect(pluginQuotaRepo.remove).not.toHaveBeenCalled();
    });
  });

  describe('isPluginProvisioned', () => {
    it('should return true when plugin is enabled and quota is active', async () => {
      const quota = createQuota({ isActive: true });
      const pluginQuota = createPluginQuota({ isProvisioned: true });

      quotaRepo.findOne!.mockResolvedValue(quota);
      pluginQuotaRepo.findOne!.mockResolvedValue(pluginQuota);

      const result = await service.isPluginProvisioned(orgId, PluginIdEnum.MICROSOFT_CALENDAR);

      expect(result).toBe(true);
    });

    it('should return false when quota does not exist', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      const result = await service.isPluginProvisioned(orgId, PluginIdEnum.MICROSOFT_CALENDAR);

      expect(result).toBe(false);
    });

    it('should return false when plugin is not enabled', async () => {
      const quota = createQuota({ isActive: true });
      const pluginQuota = createPluginQuota({ isProvisioned: false });

      quotaRepo.findOne!.mockResolvedValue(quota);
      pluginQuotaRepo.findOne!.mockResolvedValue(pluginQuota);

      const result = await service.isPluginProvisioned(orgId, PluginIdEnum.MICROSOFT_CALENDAR);

      expect(result).toBe(false);
    });
  });

  describe('getProvisionedPlugins', () => {
    it('should return only enabled plugins', async () => {
      const enabledPlugin = createPluginQuota({ id: 'p1', isProvisioned: true });
      const disabledPlugin = createPluginQuota({ id: 'p2', isProvisioned: false });
      const quota = createQuota({
        isActive: true,
        plugins: [enabledPlugin, disabledPlugin],
      });

      quotaRepo.findOne!.mockResolvedValue(quota);

      const result = await service.getProvisionedPlugins(orgId);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('p1');
    });

    it('should return empty array when quota does not exist', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      const result = await service.getProvisionedPlugins(orgId);

      expect(result).toEqual([]);
    });
  });

  describe('canAddUser', () => {
    it('should return true when member count is under limit', async () => {
      const quota = createQuota({ maxUsers: 10, isActive: true });

      quotaRepo.findOne!.mockResolvedValue(quota);
      membershipRepo.count!.mockResolvedValue(5);

      const result = await service.canAddUser(orgId);

      expect(result).toBe(true);
    });

    it('should return false when member count is at limit', async () => {
      const quota = createQuota({ maxUsers: 10, isActive: true });

      quotaRepo.findOne!.mockResolvedValue(quota);
      membershipRepo.count!.mockResolvedValue(10);

      const result = await service.canAddUser(orgId);

      expect(result).toBe(false);
    });

    it('should return false when quota does not exist', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      const result = await service.canAddUser(orgId);

      expect(result).toBe(false);
    });
  });

  describe('canAddCalendar', () => {
    it('should return true when calendar count is under limit', async () => {
      const quota = createQuota({ maxCalendars: 5, isActive: true });

      quotaRepo.findOne!.mockResolvedValue(quota);
      calendarRepo.count!.mockResolvedValue(3);

      const result = await service.canAddCalendar(orgId);

      expect(result).toBe(true);
    });

    it('should return false when calendar count is at limit', async () => {
      const quota = createQuota({ maxCalendars: 5, isActive: true });

      quotaRepo.findOne!.mockResolvedValue(quota);
      calendarRepo.count!.mockResolvedValue(5);

      const result = await service.canAddCalendar(orgId);

      expect(result).toBe(false);
    });

    it('should return false when quota does not exist', async () => {
      quotaRepo.findOne!.mockResolvedValue(null);

      const result = await service.canAddCalendar(orgId);

      expect(result).toBe(false);
    });
  });
});
