import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

import { createMockRepository } from '../../../../test/mocks';
import { OrganizationQuotaService } from '../../../organizations/services/organization-quota.service';
import {
  PluginCapability,
  PluginIdEnum,
  PluginScope,
  PluginEventType,
} from '../../constants/plugin.constants';
import { CalendarPluginConfig } from '../../entities/calendar-plugin-config.entity';
import { OrganizationPluginConfig } from '../../entities/organization-plugin-config.entity';
import type { PluginManifest } from '../interfaces/plugin.interface';
import { PluginConfigService } from './plugin-config.service';
import { PluginRegistryService } from './plugin-registry.service';

describe('PluginConfigService', () => {
  let service: PluginConfigService;
  let mockOrgConfigRepo: ReturnType<typeof createMockRepository>;
  let mockCalConfigRepo: ReturnType<typeof createMockRepository>;
  let mockPluginRegistry: jest.Mocked<PluginRegistryService>;
  let mockQuotaService: jest.Mocked<OrganizationQuotaService>;

  const pluginId = PluginIdEnum.MICROSOFT_CALENDAR;
  const organizationId = 'org-123';
  const calendarId = 'cal-456';

  const baseManifest: PluginManifest = {
    id: pluginId,
    name: 'Microsoft Calendar',
    version: '1.0.0',
    author: 'test',
    description: 'Microsoft Calendar sync',
    scopes: [PluginScope.ORGANIZATION, PluginScope.CALENDAR],
    capabilities: [PluginCapability.EVENT_HANDLER],
    handledEvents: [PluginEventType.APPOINTMENT_CREATED],
    providedData: [],
    configSchema: {
      organization: {
        tenantId: { type: 'string', required: true },
      },
      calendar: {
        calendarName: {
          type: 'string',
          inheritsFrom: 'tenantId',
        },
      },
    },
  };

  beforeEach(async () => {
    mockOrgConfigRepo = createMockRepository();
    mockCalConfigRepo = createMockRepository();

    mockPluginRegistry = {
      getManifest: jest.fn(),
      getAllPlugins: jest.fn(),
      getPlugin: jest.fn(),
      hasPlugin: jest.fn(),
      getAllManifests: jest.fn(),
    } as unknown as jest.Mocked<PluginRegistryService>;

    mockQuotaService = {
      isPluginProvisioned: jest.fn(),
      getProvisionedPlugins: jest.fn(),
    } as unknown as jest.Mocked<OrganizationQuotaService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PluginConfigService,
        { provide: getRepositoryToken(OrganizationPluginConfig), useValue: mockOrgConfigRepo },
        { provide: getRepositoryToken(CalendarPluginConfig), useValue: mockCalConfigRepo },
        { provide: PluginRegistryService, useValue: mockPluginRegistry },
        { provide: OrganizationQuotaService, useValue: mockQuotaService },
      ],
    }).compile();

    service = module.get<PluginConfigService>(PluginConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getEffectiveConfig', () => {
    it('should return null when plugin is not found in registry', async () => {
      mockPluginRegistry.getManifest.mockReturnValue(undefined);

      const result = await service.getEffectiveConfig(pluginId, organizationId, calendarId);

      expect(result).toBeNull();
    });

    it('should return null when plugin is not provisioned for the organization', async () => {
      mockPluginRegistry.getManifest.mockReturnValue(baseManifest);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(false);

      const result = await service.getEffectiveConfig(pluginId, organizationId, calendarId);

      expect(result).toBeNull();
      expect(mockQuotaService.isPluginProvisioned).toHaveBeenCalledWith(organizationId, pluginId);
    });

    it('should return null when org-only plugin has no enabled org config', async () => {
      const orgOnlyManifest: PluginManifest = {
        ...baseManifest,
        scopes: [PluginScope.ORGANIZATION],
      };
      mockPluginRegistry.getManifest.mockReturnValue(orgOnlyManifest);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgConfigRepo.findOne!.mockResolvedValue(null);

      const result = await service.getEffectiveConfig(pluginId, organizationId);

      expect(result).toBeNull();
    });

    it('should return null when calendar-only plugin has no enabled calendar config', async () => {
      const calOnlyManifest: PluginManifest = {
        ...baseManifest,
        scopes: [PluginScope.CALENDAR],
      };
      mockPluginRegistry.getManifest.mockReturnValue(calOnlyManifest);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockCalConfigRepo.findOne!.mockResolvedValue(null);

      const result = await service.getEffectiveConfig(pluginId, organizationId, calendarId);

      expect(result).toBeNull();
    });

    it('should return null when neither org nor calendar config exists', async () => {
      mockPluginRegistry.getManifest.mockReturnValue(baseManifest);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgConfigRepo.findOne!.mockResolvedValue(null);
      mockCalConfigRepo.findOne!.mockResolvedValue(null);

      const result = await service.getEffectiveConfig(pluginId, organizationId, calendarId);

      expect(result).toBeNull();
    });

    it('should merge org config only when calendar config is absent', async () => {
      mockPluginRegistry.getManifest.mockReturnValue(baseManifest);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgConfigRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: { tenantId: 'tenant-abc' },
      });
      mockCalConfigRepo.findOne!.mockResolvedValue(null);

      const result = await service.getEffectiveConfig(pluginId, organizationId, calendarId);

      expect(result).not.toBeNull();
      expect(result!.pluginId).toBe(pluginId);
      expect(result!.organizationId).toBe(organizationId);
      expect(result!.calendarId).toBe(calendarId);
      expect(result!.config).toEqual(expect.objectContaining({ tenantId: 'tenant-abc' }));
      expect(result!.isEnabled).toBe(true);
    });

    it('should merge calendar config over org config (calendar wins)', async () => {
      mockPluginRegistry.getManifest.mockReturnValue(baseManifest);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgConfigRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: { tenantId: 'tenant-abc', sharedSetting: 'org-value' },
      });
      mockCalConfigRepo.findOne!.mockResolvedValue({
        id: 'calcfg-1',
        pluginId,
        isEnabled: true,
        config: { calendarName: 'My Calendar', sharedSetting: 'cal-value' },
      });

      const result = await service.getEffectiveConfig(pluginId, organizationId, calendarId);

      expect(result).not.toBeNull();
      expect(result!.config).toEqual(
        expect.objectContaining({
          tenantId: 'tenant-abc',
          calendarName: 'My Calendar',
          sharedSetting: 'cal-value',
        }),
      );
    });

    it('should apply inheritsFrom for calendar fields when calendar value is undefined', async () => {
      mockPluginRegistry.getManifest.mockReturnValue(baseManifest);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgConfigRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: { tenantId: 'tenant-xyz' },
      });
      mockCalConfigRepo.findOne!.mockResolvedValue({
        id: 'calcfg-1',
        pluginId,
        isEnabled: true,
        config: {},
      });

      const result = await service.getEffectiveConfig(pluginId, organizationId, calendarId);

      expect(result).not.toBeNull();
      expect(result!.config.calendarName).toBe('tenant-xyz');
    });

    it('should not skip calendar lookup when calendarId is not provided', async () => {
      mockPluginRegistry.getManifest.mockReturnValue(baseManifest);
      mockQuotaService.isPluginProvisioned.mockResolvedValue(true);
      mockOrgConfigRepo.findOne!.mockResolvedValue({
        id: 'orgcfg-1',
        pluginId,
        isEnabled: true,
        config: { tenantId: 'tenant-abc' },
      });

      const result = await service.getEffectiveConfig(pluginId, organizationId);

      expect(result).not.toBeNull();
      expect(mockCalConfigRepo.findOne).not.toHaveBeenCalled();
    });
  });

  describe('getOrganizationPluginConfig', () => {
    it('should query org config by organizationId and pluginId', async () => {
      const expected = { id: 'cfg-1', pluginId, isEnabled: true, config: {} };
      mockOrgConfigRepo.findOne!.mockResolvedValue(expected);

      const result = await service.getOrganizationPluginConfig(organizationId, pluginId);

      expect(result).toEqual(expected);
      expect(mockOrgConfigRepo.findOne).toHaveBeenCalledWith({
        where: {
          organization: { id: organizationId },
          pluginId,
        },
      });
    });
  });

  describe('getCalendarPluginConfig', () => {
    it('should query calendar config by calendarId and pluginId', async () => {
      const expected = { id: 'cfg-2', pluginId, isEnabled: true, config: {} };
      mockCalConfigRepo.findOne!.mockResolvedValue(expected);

      const result = await service.getCalendarPluginConfig(calendarId, pluginId);

      expect(result).toEqual(expected);
      expect(mockCalConfigRepo.findOne).toHaveBeenCalledWith({
        where: {
          calendar: { id: calendarId },
          pluginId,
        },
      });
    });
  });

  describe('getOrganizationPlugins', () => {
    it('should return all plugin configs for an organization', async () => {
      const configs = [{ id: 'cfg-1', pluginId, isEnabled: true }];
      mockOrgConfigRepo.find!.mockResolvedValue(configs);

      const result = await service.getOrganizationPlugins(organizationId);

      expect(result).toEqual(configs);
      expect(mockOrgConfigRepo.find).toHaveBeenCalledWith({
        where: { organization: { id: organizationId } },
        order: { createdAt: 'ASC' },
      });
    });
  });

  describe('getCalendarPlugins', () => {
    it('should return all plugin configs for a calendar', async () => {
      const configs = [{ id: 'cfg-2', pluginId, isEnabled: true }];
      mockCalConfigRepo.find!.mockResolvedValue(configs);

      const result = await service.getCalendarPlugins(calendarId);

      expect(result).toEqual(configs);
      expect(mockCalConfigRepo.find).toHaveBeenCalledWith({
        where: { calendar: { id: calendarId } },
        order: { createdAt: 'ASC' },
      });
    });
  });
});
