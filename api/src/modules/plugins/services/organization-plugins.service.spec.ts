import { ConflictException, ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

import { createMockRepository, createMockQueryBuilder } from '../../../test/mocks';
import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { OrganizationQuotaService } from '../../organizations/services/organization-quota.service';
import {
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../constants/plugin.constants';
import { CalendarPluginConfig } from '../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../entities/organization-plugin-config.entity';
import { PluginRegistryService } from '../infrastructure/services/plugin-registry.service';
import type { PluginManifest } from '../infrastructure/interfaces/plugin.interface';
import { OrganizationPluginsService } from './organization-plugins.service';

describe('OrganizationPluginsService', () => {
  let service: OrganizationPluginsService;
  let mockOrgPluginRepo: ReturnType<typeof createMockRepository>;
  let mockCalPluginRepo: ReturnType<typeof createMockRepository>;
  let mockPluginRegistry: jest.Mocked<PluginRegistryService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockQuotaService: jest.Mocked<OrganizationQuotaService>;

  const pluginId = PluginIdEnum.MICROSOFT_CALENDAR;
  const organizationId = 'org-123';
  const userId = 'user-789';

  const testManifest: PluginManifest = {
    id: pluginId,
    name: 'Microsoft Calendar',
    version: '1.0.0',
    author: 'mpXappointment',
    scopes: [PluginScope.ORGANIZATION, PluginScope.CALENDAR],
    capabilities: [PluginCapability.EVENT_HANDLER],
    handledEvents: [PluginEventType.APPOINTMENT_CREATED],
    providedData: [],
    configSchema: {},
  };

  beforeEach(async () => {
    mockOrgPluginRepo = createMockRepository();
    mockCalPluginRepo = createMockRepository();

    const mockQb = createMockQueryBuilder();
    mockQb.getRawMany!.mockResolvedValue([]);
    mockCalPluginRepo.createQueryBuilder!.mockReturnValue(mockQb);

    mockPluginRegistry = {
      getAllManifests: jest.fn().mockReturnValue([testManifest]),
      getManifest: jest.fn().mockReturnValue(testManifest),
      getPlugin: jest.fn(),
      getAllPlugins: jest.fn(),
      hasPlugin: jest.fn(),
    } as unknown as jest.Mocked<PluginRegistryService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockQuotaService = {
      isPluginProvisioned: jest.fn(),
      getProvisionedPlugins: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<OrganizationQuotaService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrganizationPluginsService,
        { provide: getRepositoryToken(OrganizationPluginConfig), useValue: mockOrgPluginRepo },
        { provide: getRepositoryToken(CalendarPluginConfig), useValue: mockCalPluginRepo },
        { provide: PluginRegistryService, useValue: mockPluginRegistry },
        { provide: AuditService, useValue: mockAuditService },
        { provide: OrganizationQuotaService, useValue: mockQuotaService },
      ],
    }).compile();

    service = module.get<OrganizationPluginsService>(OrganizationPluginsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getPlugins', () => {
    it('should return plugin list items with provisioned and enabled status', async () => {
      mockOrgPluginRepo.find!.mockResolvedValue([
        { pluginId, isEnabled: true, config: { key: 'val' } },
      ]);
      mockQuotaService.getProvisionedPlugins.mockResolvedValue([{ pluginId } as any]);

      const result = await service.getPlugins(organizationId);

      expect(result).toHaveLength(1);
      expect(result[0].manifest).toEqual(testManifest);
      expect(result[0].isProvisioned).toBe(true);
      expect(result[0].isEnabled).toBe(true);
    });

    it('should mark plugin as not enabled when no org config exists', async () => {
      mockOrgPluginRepo.find!.mockResolvedValue([]);
      mockQuotaService.getProvisionedPlugins.mockResolvedValue([{ pluginId } as any]);

      const result = await service.getPlugins(organizationId);

      expect(result[0].isProvisioned).toBe(true);
      expect(result[0].isEnabled).toBe(false);
    });

    it('should mark plugin as not provisioned when quota does not include it', async () => {
      mockOrgPluginRepo.find!.mockResolvedValue([]);
      mockQuotaService.getProvisionedPlugins.mockResolvedValue([]);

      const result = await service.getPlugins(organizationId);

      expect(result[0].isProvisioned).toBe(false);
      expect(result[0].isEnabled).toBe(false);
    });
  });

  describe('getPluginConfig', () => {
    it('should return plugin config for organization', async () => {
      const existingConfig = {
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: { tenantId: 'abc' },
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockOrgPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);

      const result = await service.getPluginConfig(organizationId, pluginId);

      expect(result.id).toBe('orgcfg-1');
      expect(result.isProvisioned).toBe(true);
      expect(result.isEnabled).toBe(true);
      expect(result.manifest).toEqual(testManifest);
    });

    it('should throw NotFoundException when config not found', async () => {
      mockOrgPluginRepo.findOne!.mockResolvedValue(null);

      await expect(service.getPluginConfig(organizationId, pluginId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('installPlugin', () => {
    it('should create config row and log audit', async () => {
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgPluginRepo.findOne!.mockResolvedValue(null);
      const createdConfig = {
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockOrgPluginRepo.create!.mockReturnValue(createdConfig);
      mockOrgPluginRepo.save!.mockResolvedValue(createdConfig);

      const result = await service.installPlugin(organizationId, pluginId, userId);

      expect(result.isEnabled).toBe(true);
      expect(result.isProvisioned).toBe(true);
      expect(mockOrgPluginRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          pluginId,
          isEnabled: true,
          config: {},
        }),
      );
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.PLUGIN.CONFIGURED,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should throw ForbiddenException when not provisioned', async () => {
      mockQuotaService.isPluginProvisioned.mockResolvedValue(false);

      await expect(service.installPlugin(organizationId, pluginId, userId)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw ConflictException when plugin is already installed', async () => {
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgPluginRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: {},
      });

      await expect(service.installPlugin(organizationId, pluginId, userId)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('uninstallPlugin', () => {
    const mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        find: jest.fn().mockResolvedValue([]),
        delete: jest.fn(),
        update: jest.fn(),
      },
    };

    beforeEach(() => {
      (mockOrgPluginRepo as any).manager = {
        connection: {
          createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
        },
      };
    });

    it('should uninstall plugin, delete calendar configs, and delete org config row', async () => {
      const orgConfig = {
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
      };
      mockOrgPluginRepo.findOne!.mockResolvedValue(orgConfig);

      const calendarConfigs = [
        { id: 'calcfg-1', calendar: { id: 'cal-1' } },
        { id: 'calcfg-2', calendar: { id: 'cal-2' } },
      ];
      mockQueryRunner.manager.find.mockResolvedValue(calendarConfigs);

      await service.uninstallPlugin(organizationId, pluginId, userId);

      expect(mockQueryRunner.manager.delete).toHaveBeenCalledWith(CalendarPluginConfig, {
        organizationPluginConfig: { id: 'orgcfg-1' },
      });
      expect(mockQueryRunner.manager.delete).toHaveBeenCalledWith(
        OrganizationPluginConfig,
        'orgcfg-1',
      );
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();

      expect(mockAuditService.log).toHaveBeenCalledTimes(3);
    });

    it('should throw NotFoundException when org config not found', async () => {
      mockOrgPluginRepo.findOne!.mockResolvedValue(null);

      await expect(service.uninstallPlugin(organizationId, pluginId, userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should rollback transaction on error', async () => {
      const orgConfig = { id: 'orgcfg-1', pluginId, isEnabled: true };
      mockOrgPluginRepo.findOne!.mockResolvedValue(orgConfig);
      mockQueryRunner.manager.find.mockRejectedValue(new Error('DB error'));

      await expect(service.uninstallPlugin(organizationId, pluginId, userId)).rejects.toThrow(
        'DB error',
      );

      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });

  describe('updatePlugin', () => {
    it('should update plugin config and log audit', async () => {
      const existingConfig = {
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: { oldKey: 'oldVal' },
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockOrgPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgPluginRepo.save!.mockResolvedValue({
        ...existingConfig,
        config: { newKey: 'newVal' },
      });

      const result = await service.updatePlugin(organizationId, pluginId, userId, {
        config: { newKey: 'newVal' },
      });

      expect(result.config).toEqual({ newKey: 'newVal' });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          eventType: EventTypes.PLUGIN.CONFIGURED,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should throw NotFoundException when config not found', async () => {
      mockOrgPluginRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.updatePlugin(organizationId, pluginId, userId, { config: {} }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when not provisioned', async () => {
      mockOrgPluginRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: {},
      });
      mockQuotaService.isPluginProvisioned.mockResolvedValue(false);

      await expect(
        service.updatePlugin(organizationId, pluginId, userId, { config: {} }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should not log audit when no changes are provided', async () => {
      const existingConfig = {
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockOrgPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgPluginRepo.save!.mockResolvedValue(existingConfig);

      await service.updatePlugin(organizationId, pluginId, userId, {});

      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('getInternalData', () => {
    it('should return internal data for configured plugin', async () => {
      mockOrgPluginRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        internalData: { refreshToken: 'xyz', lastSync: '2025-01-01' },
      });

      const result = await service.getInternalData(organizationId, pluginId);

      expect(result).toEqual({ refreshToken: 'xyz', lastSync: '2025-01-01' });
    });

    it('should return empty object when internalData is null', async () => {
      mockOrgPluginRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        internalData: null,
      });

      const result = await service.getInternalData(organizationId, pluginId);

      expect(result).toEqual({});
    });

    it('should throw NotFoundException when plugin is not configured', async () => {
      mockOrgPluginRepo.findOne!.mockResolvedValue(null);

      await expect(service.getInternalData(organizationId, pluginId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateInternalData', () => {
    it('should merge new data into existing internal data', async () => {
      const existingConfig = {
        id: 'orgcfg-1',
        internalData: { existingKey: 'existingVal' },
      };
      mockOrgPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockOrgPluginRepo.save!.mockResolvedValue(existingConfig);

      await service.updateInternalData(organizationId, pluginId, { newKey: 'newVal' });

      expect(mockOrgPluginRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          internalData: { existingKey: 'existingVal', newKey: 'newVal' },
        }),
      );
    });

    it('should throw NotFoundException when plugin is not configured', async () => {
      mockOrgPluginRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.updateInternalData(organizationId, pluginId, { key: 'val' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('setInternalData', () => {
    it('should replace internal data entirely', async () => {
      const existingConfig = {
        id: 'orgcfg-1',
        internalData: { oldKey: 'oldVal' },
      };
      mockOrgPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockOrgPluginRepo.save!.mockResolvedValue(existingConfig);

      await service.setInternalData(organizationId, pluginId, { replacement: 'data' });

      expect(mockOrgPluginRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          internalData: { replacement: 'data' },
        }),
      );
    });
  });

  describe('clearInternalData', () => {
    it('should set internal data to empty object', async () => {
      const existingConfig = {
        id: 'orgcfg-1',
        internalData: { someKey: 'someVal' },
      };
      mockOrgPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockOrgPluginRepo.save!.mockResolvedValue(existingConfig);

      await service.clearInternalData(organizationId, pluginId);

      expect(mockOrgPluginRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          internalData: {},
        }),
      );
    });
  });
});
