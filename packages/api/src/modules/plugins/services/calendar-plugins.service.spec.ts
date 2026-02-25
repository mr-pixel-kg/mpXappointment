import { ConflictException, ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

import { createMockRepository, createMockQueryBuilder } from '../../../test/mocks';
import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { PluginQuotaPort } from '../infrastructure/interfaces/plugin-quota.port';
import { PluginContextFactory } from '../infrastructure/services/plugin-context.factory';
import {
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../constants/plugin.constants';
import { CalendarPluginConfig } from '../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../entities/organization-plugin-config.entity';
import { PluginConfigService } from '../infrastructure/services/plugin-config.service';
import { PluginRegistryService } from '../infrastructure/services/plugin-registry.service';
import type { PluginManifest } from '../infrastructure/interfaces/plugin.interface';
import { CalendarPluginsService } from './calendar-plugins.service';

describe('CalendarPluginsService', () => {
  let service: CalendarPluginsService;
  let mockCalPluginRepo: ReturnType<typeof createMockRepository>;
  let mockOrgPluginRepo: ReturnType<typeof createMockRepository>;
  let mockPluginRegistry: jest.Mocked<PluginRegistryService>;
  let mockPluginConfigService: jest.Mocked<PluginConfigService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockQuotaService: jest.Mocked<PluginQuotaPort>;
  let mockContextFactory: jest.Mocked<PluginContextFactory>;

  const pluginId = PluginIdEnum.MICROSOFT_CALENDAR;
  const organizationId = 'org-123';
  const calendarId = 'cal-456';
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
    mockCalPluginRepo = createMockRepository();
    mockOrgPluginRepo = createMockRepository();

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

    mockPluginConfigService = {
      getEffectiveConfig: jest.fn(),
    } as unknown as jest.Mocked<PluginConfigService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockQuotaService = {
      isPluginProvisioned: jest.fn(),
      getProvisionedPlugins: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<PluginQuotaPort>;

    mockContextFactory = {
      create: jest.fn().mockReturnValue({
        pluginId,
        organizationId,
        calendarId,
        config: {},
        logger: new Logger('test'),
        data: {
          get: jest.fn(),
          set: jest.fn(),
          delete: jest.fn(),
          getAll: jest.fn(),
          findByValue: jest.fn(),
        },
        internalData: { get: jest.fn(), update: jest.fn(), set: jest.fn(), clear: jest.fn() },
        i18n: { t: jest.fn() },
      }),
    } as unknown as jest.Mocked<PluginContextFactory>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarPluginsService,
        { provide: getRepositoryToken(CalendarPluginConfig), useValue: mockCalPluginRepo },
        { provide: getRepositoryToken(OrganizationPluginConfig), useValue: mockOrgPluginRepo },
        { provide: PluginRegistryService, useValue: mockPluginRegistry },
        { provide: PluginConfigService, useValue: mockPluginConfigService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: PluginQuotaPort, useValue: mockQuotaService },
        { provide: PluginContextFactory, useValue: mockContextFactory },
      ],
    }).compile();

    service = module.get<CalendarPluginsService>(CalendarPluginsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getPlugins', () => {
    it('should return plugin list items with provisioned and enabled status', async () => {
      mockOrgPluginRepo.find!.mockResolvedValue([
        { pluginId, isEnabled: true, config: { key: 'val' } },
      ]);
      mockCalPluginRepo.find!.mockResolvedValue([
        { pluginId, isEnabled: true, config: { calKey: 'calVal' } },
      ]);
      mockQuotaService.getProvisionedPlugins.mockResolvedValue([{ pluginId } as any]);

      const result = await service.getPlugins(organizationId, calendarId);

      expect(result).toHaveLength(1);
      expect(result[0].manifest).toEqual(testManifest);
      expect(result[0].isProvisioned).toBe(true);
      expect(result[0].isEnabled).toBe(true);
    });

    it('should filter to only CALENDAR-scoped manifests', async () => {
      const orgOnlyManifest: PluginManifest = {
        ...testManifest,
        id: 'org-only-plugin' as PluginIdEnum,
        scopes: [PluginScope.ORGANIZATION],
      };
      mockPluginRegistry.getAllManifests.mockReturnValue([testManifest, orgOnlyManifest]);
      mockOrgPluginRepo.find!.mockResolvedValue([]);
      mockCalPluginRepo.find!.mockResolvedValue([]);
      mockQuotaService.getProvisionedPlugins.mockResolvedValue([]);

      const result = await service.getPlugins(organizationId, calendarId);

      expect(result).toHaveLength(1);
      expect(result[0].manifest.id).toBe(pluginId);
    });

    it('should mark plugin as not provisioned when quota does not include it', async () => {
      mockOrgPluginRepo.find!.mockResolvedValue([]);
      mockCalPluginRepo.find!.mockResolvedValue([]);
      mockQuotaService.getProvisionedPlugins.mockResolvedValue([]);

      const result = await service.getPlugins(organizationId, calendarId);

      expect(result[0].isProvisioned).toBe(false);
      expect(result[0].isEnabled).toBe(false);
    });
  });

  describe('installPlugin', () => {
    it('should install a plugin on a calendar', async () => {
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgPluginRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
      });
      mockCalPluginRepo.findOne!.mockResolvedValue(null);

      const savedConfig = {
        id: 'calcfg-1',
        pluginId,
        isEnabled: true,
        config: { syncEnabled: true },
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockCalPluginRepo.create!.mockReturnValue(savedConfig);
      mockCalPluginRepo.save!.mockResolvedValue(savedConfig);

      const result = await service.installPlugin(organizationId, calendarId, pluginId, userId, {
        config: { syncEnabled: true },
      });

      expect(result.id).toBe('calcfg-1');
      expect(result.pluginId).toBe(pluginId);
      expect(result.isEnabled).toBe(true);
      expect(result.isProvisioned).toBe(true);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.PLUGIN.ADDED_TO_CALENDAR,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should throw NotFoundException when plugin is not in registry', async () => {
      mockPluginRegistry.getManifest.mockReturnValue(undefined);

      await expect(
        service.installPlugin(organizationId, calendarId, pluginId, userId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when plugin does not have calendar scope', async () => {
      const orgOnlyManifest: PluginManifest = {
        ...testManifest,
        scopes: [PluginScope.ORGANIZATION],
      };
      mockPluginRegistry.getManifest.mockReturnValue(orgOnlyManifest);

      await expect(
        service.installPlugin(organizationId, calendarId, pluginId, userId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when plugin is not provisioned', async () => {
      mockQuotaService.isPluginProvisioned.mockResolvedValue(false);

      await expect(
        service.installPlugin(organizationId, calendarId, pluginId, userId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when org plugin is not installed', async () => {
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgPluginRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.installPlugin(organizationId, calendarId, pluginId, userId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when plugin is already installed', async () => {
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgPluginRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
      });
      mockCalPluginRepo.findOne!.mockResolvedValue({
        id: 'calcfg-existing',
        pluginId,
      });

      await expect(
        service.installPlugin(organizationId, calendarId, pluginId, userId),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updatePlugin', () => {
    it('should update plugin config and isEnabled', async () => {
      const existingConfig = {
        id: 'calcfg-1',
        pluginId,
        isEnabled: false,
        config: { oldKey: 'oldVal' },
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockCalPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockCalPluginRepo.save!.mockResolvedValue({
        ...existingConfig,
        isEnabled: true,
        config: { newKey: 'newVal' },
      });

      const result = await service.updatePlugin(calendarId, pluginId, userId, {
        config: { newKey: 'newVal' },
        isEnabled: true,
      });

      expect(result.isEnabled).toBe(true);
      expect(result.config).toEqual({ newKey: 'newVal' });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          eventType: EventTypes.PLUGIN.CONFIGURED,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should throw NotFoundException when plugin is not installed', async () => {
      mockCalPluginRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.updatePlugin(calendarId, pluginId, userId, { isEnabled: false }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should not log audit when no changes are provided', async () => {
      const existingConfig = {
        id: 'calcfg-1',
        pluginId,
        isEnabled: true,
        config: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockCalPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockCalPluginRepo.save!.mockResolvedValue(existingConfig);

      await service.updatePlugin(calendarId, pluginId, userId, {});

      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('removePlugin', () => {
    it('should remove plugin and log audit', async () => {
      const existingConfig = {
        id: 'calcfg-1',
        pluginId,
      };
      mockCalPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockCalPluginRepo.delete!.mockResolvedValue({ affected: 1 });

      await service.removePlugin(calendarId, pluginId, userId);

      expect(mockCalPluginRepo.delete).toHaveBeenCalledWith('calcfg-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          actorType: ActorType.USER,
          eventType: EventTypes.PLUGIN.REMOVED_FROM_CALENDAR,
          resourceType: 'calendar_plugin_config',
          resourceId: 'calcfg-1',
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should throw NotFoundException when plugin is not installed', async () => {
      mockCalPluginRepo.findOne!.mockResolvedValue(null);

      await expect(service.removePlugin(calendarId, pluginId, userId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getInternalData', () => {
    it('should return internal data for installed plugin', async () => {
      mockCalPluginRepo.findOne!.mockResolvedValue({
        id: 'calcfg-1',
        internalData: { token: 'abc', cursor: 123 },
      });

      const result = await service.getInternalData(calendarId, pluginId);

      expect(result).toEqual({ token: 'abc', cursor: 123 });
    });

    it('should return empty object when internalData is null', async () => {
      mockCalPluginRepo.findOne!.mockResolvedValue({
        id: 'calcfg-1',
        internalData: null,
      });

      const result = await service.getInternalData(calendarId, pluginId);

      expect(result).toEqual({});
    });

    it('should throw NotFoundException when plugin is not installed', async () => {
      mockCalPluginRepo.findOne!.mockResolvedValue(null);

      await expect(service.getInternalData(calendarId, pluginId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateInternalData', () => {
    it('should merge new data into existing internal data', async () => {
      const existingConfig = {
        id: 'calcfg-1',
        internalData: { existingKey: 'existingVal' },
      };
      mockCalPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockCalPluginRepo.save!.mockResolvedValue(existingConfig);

      await service.updateInternalData(calendarId, pluginId, { newKey: 'newVal' });

      expect(mockCalPluginRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          internalData: { existingKey: 'existingVal', newKey: 'newVal' },
        }),
      );
    });

    it('should throw NotFoundException when plugin is not installed', async () => {
      mockCalPluginRepo.findOne!.mockResolvedValue(null);

      await expect(
        service.updateInternalData(calendarId, pluginId, { key: 'val' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('setInternalData', () => {
    it('should replace internal data entirely', async () => {
      const existingConfig = {
        id: 'calcfg-1',
        internalData: { oldKey: 'oldVal' },
      };
      mockCalPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockCalPluginRepo.save!.mockResolvedValue(existingConfig);

      await service.setInternalData(calendarId, pluginId, { replacement: 'data' });

      expect(mockCalPluginRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          internalData: { replacement: 'data' },
        }),
      );
    });
  });

  describe('clearInternalData', () => {
    it('should set internal data to empty object', async () => {
      const existingConfig = {
        id: 'calcfg-1',
        internalData: { someKey: 'someVal' },
      };
      mockCalPluginRepo.findOne!.mockResolvedValue(existingConfig);
      mockCalPluginRepo.save!.mockResolvedValue(existingConfig);

      await service.clearInternalData(calendarId, pluginId);

      expect(mockCalPluginRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          internalData: {},
        }),
      );
    });
  });
});
