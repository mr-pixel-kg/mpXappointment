import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
import type { IPlugin, PluginManifest } from '../interfaces/plugin.interface';
import { PluginRegistryService } from './plugin-registry.service';
import { PluginDiscoveryService } from './plugin-discovery.service';

describe('PluginRegistryService', () => {
  let service: PluginRegistryService;
  let mockDiscoveryService: jest.Mocked<PluginDiscoveryService>;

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
    const mockPlugins = new Map();
    mockPlugins.set(PluginIdEnum.MICROSOFT_CALENDAR, {
      pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
      metatype: class TestPlugin {},
      instance: mockPluginInstance,
    });

    mockDiscoveryService = {
      getComponents: jest.fn().mockReturnValue({
        plugins: mockPlugins,
        eventHandlers: new Map(),
        dataProviders: new Map(),
        healthProviders: new Map(),
        inferredCapabilities: new Map(),
        inferredHandledEvents: new Map(),
        inferredProvidedData: new Map(),
      }),
    } as unknown as jest.Mocked<PluginDiscoveryService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PluginRegistryService,
        { provide: PluginDiscoveryService, useValue: mockDiscoveryService },
        { provide: ConfigService, useValue: { get: () => ({}) } },
      ],
    }).compile();

    service = module.get<PluginRegistryService>(PluginRegistryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('onModuleInit', () => {
    it('should register plugins from discovery service', () => {
      service.onModuleInit();

      expect(mockDiscoveryService.getComponents).toHaveBeenCalled();
      expect(service.getAllPlugins()).toHaveLength(1);
    });

    it('should make plugins available via getAllPlugins after init', () => {
      service.onModuleInit();

      const plugins = service.getAllPlugins();
      expect(plugins).toHaveLength(1);
      expect(plugins[0].manifest.name).toBe('Microsoft Calendar');
    });

    it('should handle empty plugins gracefully', () => {
      mockDiscoveryService.getComponents.mockReturnValue({
        plugins: new Map(),
        eventHandlers: new Map(),
        dataProviders: new Map(),
        healthProviders: new Map(),
        inferredCapabilities: new Map(),
        inferredHandledEvents: new Map(),
        inferredProvidedData: new Map(),
      } as any);

      service.onModuleInit();

      expect(service.getAllPlugins()).toHaveLength(0);
    });
  });

  describe('getAllPlugins', () => {
    it('should return empty array when no plugins are registered', () => {
      expect(service.getAllPlugins()).toEqual([]);
    });

    it('should return all registered plugins', () => {
      service.onModuleInit();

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

    it('should return registered plugin by ID', () => {
      service.onModuleInit();

      const plugin = service.getPlugin(PluginIdEnum.MICROSOFT_CALENDAR);
      expect(plugin).toBeDefined();
      expect(plugin!.manifest.id).toBe(PluginIdEnum.MICROSOFT_CALENDAR);
    });
  });

  describe('getManifest', () => {
    it('should return undefined for unregistered plugin', () => {
      expect(service.getManifest(PluginIdEnum.MICROSOFT_CALENDAR)).toBeUndefined();
    });

    it('should return manifest for registered plugin', () => {
      service.onModuleInit();

      const manifest = service.getManifest(PluginIdEnum.MICROSOFT_CALENDAR);
      expect(manifest).toMatchObject(testManifest);
    });
  });

  describe('hasPlugin', () => {
    it('should return false for unregistered plugin', () => {
      expect(service.hasPlugin(PluginIdEnum.MICROSOFT_CALENDAR)).toBe(false);
    });

    it('should return true for registered plugin', () => {
      service.onModuleInit();

      expect(service.hasPlugin(PluginIdEnum.MICROSOFT_CALENDAR)).toBe(true);
    });
  });

  describe('getAllManifests', () => {
    it('should return empty array when no plugins registered', () => {
      expect(service.getAllManifests()).toEqual([]);
    });

    it('should return all manifests', () => {
      service.onModuleInit();

      const manifests = service.getAllManifests();
      expect(manifests).toHaveLength(1);
      expect(manifests[0]).toMatchObject(testManifest);
    });
  });
});
