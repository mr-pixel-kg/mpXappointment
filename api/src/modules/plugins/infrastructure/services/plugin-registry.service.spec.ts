import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DiscoveryService, Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';

jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

import {
  PluginCapability,
  PluginEventType,
  PluginIdEnum,
  PluginScope,
} from '../../constants/plugin.constants';
import { PLUGIN_METADATA_KEY } from '../decorators/plugin.decorator';
import type { IPlugin, PluginManifest } from '../interfaces/plugin.interface';
import { PluginRegistryService } from './plugin-registry.service';

describe('PluginRegistryService', () => {
  let service: PluginRegistryService;
  let mockDiscoveryService: jest.Mocked<DiscoveryService>;
  let mockReflector: jest.Mocked<Reflector>;

  const testManifest: PluginManifest = {
    id: PluginIdEnum.MICROSOFT_CALENDAR,
    name: 'Microsoft Calendar',
    version: '1.0.0',
    author: 'test',
    description: 'Syncs with Microsoft Calendar',
    scopes: [PluginScope.ORGANIZATION, PluginScope.CALENDAR],
    capabilities: [PluginCapability.EVENT_HANDLER],
    handledEvents: [PluginEventType.APPOINTMENT_CREATED],
    providedData: [],
    configSchema: {},
  };

  const mockPluginInstance: IPlugin = {
    onLoad: jest.fn().mockResolvedValue(undefined),
    createManifest: jest.fn().mockReturnValue(testManifest),
  };

  beforeEach(async () => {
    mockDiscoveryService = {
      getProviders: jest.fn().mockReturnValue([]),
    } as unknown as jest.Mocked<DiscoveryService>;

    mockReflector = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as jest.Mocked<Reflector>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PluginRegistryService,
        { provide: DiscoveryService, useValue: mockDiscoveryService },
        { provide: Reflector, useValue: mockReflector },
        { provide: ConfigService, useValue: { get: () => ({}) } },
      ],
    }).compile();

    service = module.get<PluginRegistryService>(PluginRegistryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('onModuleInit', () => {
    it('should discover plugins from providers', async () => {
      const mockMetatype = class TestPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: mockPluginInstance },
      ] as any);
      mockReflector.get.mockReturnValue(PluginIdEnum.MICROSOFT_CALENDAR);

      await service.onModuleInit();

      expect(mockDiscoveryService.getProviders).toHaveBeenCalled();
      expect(mockReflector.get).toHaveBeenCalledWith(PLUGIN_METADATA_KEY, mockMetatype);
    });

    it('should call onLoad when plugin has onLoad method', async () => {
      const mockMetatype = class TestPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: mockPluginInstance },
      ] as any);
      mockReflector.get.mockReturnValue(PluginIdEnum.MICROSOFT_CALENDAR);

      await service.onModuleInit();

      expect(mockPluginInstance.onLoad).toHaveBeenCalled();
    });

    it('should handle onLoad errors gracefully without throwing', async () => {
      const failingPlugin: IPlugin = {
        onLoad: jest.fn().mockRejectedValue(new Error('Load failed')),
        createManifest: jest.fn().mockReturnValue(testManifest),
      };
      const mockMetatype = class FailPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: failingPlugin },
      ] as any);
      mockReflector.get.mockReturnValue(PluginIdEnum.MICROSOFT_CALENDAR);

      await expect(service.onModuleInit()).resolves.not.toThrow();
    });

    it('should skip providers without metatype or instance', async () => {
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: undefined, instance: undefined },
        { metatype: null, instance: mockPluginInstance },
      ] as any);

      await service.onModuleInit();

      expect(mockReflector.get).not.toHaveBeenCalled();
    });

    it('should skip providers without plugin metadata', async () => {
      const mockMetatype = class NoPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: {} },
      ] as any);
      mockReflector.get.mockReturnValue(undefined);

      await service.onModuleInit();

      expect(service.getAllPlugins()).toHaveLength(0);
    });
  });

  describe('getAllPlugins', () => {
    it('should return empty array when no plugins are registered', () => {
      expect(service.getAllPlugins()).toEqual([]);
    });

    it('should return all registered plugins', async () => {
      const mockMetatype = class TestPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: mockPluginInstance },
      ] as any);
      mockReflector.get.mockReturnValue(PluginIdEnum.MICROSOFT_CALENDAR);

      await service.onModuleInit();

      const plugins = service.getAllPlugins();
      expect(plugins).toHaveLength(1);
      expect(plugins[0].manifest).toEqual(testManifest);
      expect(plugins[0].instance).toBe(mockPluginInstance);
    });
  });

  describe('getPlugin', () => {
    it('should return undefined for unregistered plugin', () => {
      expect(service.getPlugin(PluginIdEnum.MICROSOFT_CALENDAR)).toBeUndefined();
    });

    it('should return registered plugin by ID', async () => {
      const mockMetatype = class TestPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: mockPluginInstance },
      ] as any);
      mockReflector.get.mockReturnValue(PluginIdEnum.MICROSOFT_CALENDAR);

      await service.onModuleInit();

      const plugin = service.getPlugin(PluginIdEnum.MICROSOFT_CALENDAR);
      expect(plugin).toBeDefined();
      expect(plugin!.manifest.id).toBe(PluginIdEnum.MICROSOFT_CALENDAR);
    });
  });

  describe('getManifest', () => {
    it('should return undefined for unregistered plugin', () => {
      expect(service.getManifest(PluginIdEnum.MICROSOFT_CALENDAR)).toBeUndefined();
    });

    it('should return manifest for registered plugin', async () => {
      const mockMetatype = class TestPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: mockPluginInstance },
      ] as any);
      mockReflector.get.mockReturnValue(PluginIdEnum.MICROSOFT_CALENDAR);

      await service.onModuleInit();

      const manifest = service.getManifest(PluginIdEnum.MICROSOFT_CALENDAR);
      expect(manifest).toMatchObject(testManifest);
    });
  });

  describe('hasPlugin', () => {
    it('should return false for unregistered plugin', () => {
      expect(service.hasPlugin(PluginIdEnum.MICROSOFT_CALENDAR)).toBe(false);
    });

    it('should return true for registered plugin', async () => {
      const mockMetatype = class TestPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: mockPluginInstance },
      ] as any);
      mockReflector.get.mockReturnValue(PluginIdEnum.MICROSOFT_CALENDAR);

      await service.onModuleInit();

      expect(service.hasPlugin(PluginIdEnum.MICROSOFT_CALENDAR)).toBe(true);
    });
  });

  describe('getAllManifests', () => {
    it('should return empty array when no plugins registered', () => {
      expect(service.getAllManifests()).toEqual([]);
    });

    it('should return all manifests', async () => {
      const mockMetatype = class TestPlugin {};
      mockDiscoveryService.getProviders.mockReturnValue([
        { metatype: mockMetatype, instance: mockPluginInstance },
      ] as any);
      mockReflector.get.mockReturnValue(PluginIdEnum.MICROSOFT_CALENDAR);

      await service.onModuleInit();

      const manifests = service.getAllManifests();
      expect(manifests).toHaveLength(1);
      expect(manifests[0]).toEqual(testManifest);
    });
  });
});
