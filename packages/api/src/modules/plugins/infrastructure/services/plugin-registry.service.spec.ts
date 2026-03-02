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
  PluginStatus,
} from '../../constants/plugin.constants';
import type { IPlugin, PluginManifest } from '../interfaces/plugin.interface';
import { PLUGIN_METADATA_KEY } from '../decorators/plugin.decorator';
import { PluginRegistryService } from './plugin-registry.service';
import { PluginI18nService } from './plugin-i18n.service';

describe('PluginRegistryService', () => {
  let service: PluginRegistryService;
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

  class TestPlugin {}
  Reflect.defineMetadata(PLUGIN_METADATA_KEY, PluginIdEnum.MICROSOFT_CALENDAR, TestPlugin);

  const createProviderWrapper = (metatype: new () => unknown, instance: unknown) => ({
    metatype,
    instance,
    name: metatype.name,
    token: metatype,
    isAlias: false,
  });

  beforeEach(async () => {
    mockReflector = {
      get: jest.fn().mockImplementation((key: string, target: unknown) => {
        return Reflect.getMetadata(key, target as object);
      }),
    } as unknown as jest.Mocked<Reflector>;

    const mockDiscovery = {
      getProviders: jest
        .fn()
        .mockReturnValue([createProviderWrapper(TestPlugin, mockPluginInstance)]),
    } as unknown as jest.Mocked<DiscoveryService>;

    const mockI18nService = {
      registerTranslations: jest.fn(),
      forPlugin: jest.fn(),
    } as unknown as jest.Mocked<PluginI18nService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PluginRegistryService,
        { provide: DiscoveryService, useValue: mockDiscovery },
        { provide: Reflector, useValue: mockReflector },
        { provide: PluginI18nService, useValue: mockI18nService },
        { provide: ConfigService, useValue: { get: () => ({}) } },
      ],
    }).compile();

    service = module.get<PluginRegistryService>(PluginRegistryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('onModuleInit', () => {
    it('should discover and register plugins', () => {
      service.onModuleInit();

      expect(service.getAllPlugins()).toHaveLength(1);
    });

    it('should set plugins to LOADING status after discovery', () => {
      service.onModuleInit();

      const plugin = service.getPlugin(PluginIdEnum.MICROSOFT_CALENDAR);
      expect(plugin?.status).toBe(PluginStatus.LOADING);
    });

    it('should make plugins available via getAllPlugins after init', () => {
      service.onModuleInit();

      const plugins = service.getAllPlugins();
      expect(plugins).toHaveLength(1);
      expect(plugins[0].manifest.name).toBe('Microsoft Calendar');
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

  describe('isReady / markReady / markError', () => {
    it('should return false for unknown plugin', () => {
      expect(service.isReady('unknown' as PluginIdEnum)).toBe(false);
    });

    it('should return false for discovered but not-yet-loaded plugin', () => {
      service.onModuleInit();

      expect(service.isReady(PluginIdEnum.MICROSOFT_CALENDAR)).toBe(false);
    });

    it('should return true after markReady', () => {
      service.onModuleInit();
      service.markReady(PluginIdEnum.MICROSOFT_CALENDAR);

      expect(service.isReady(PluginIdEnum.MICROSOFT_CALENDAR)).toBe(true);
    });

    it('should set ERROR status after markError', () => {
      service.onModuleInit();
      service.markError(PluginIdEnum.MICROSOFT_CALENDAR);

      expect(service.getStatus(PluginIdEnum.MICROSOFT_CALENDAR)).toBe(PluginStatus.ERROR);
      expect(service.isReady(PluginIdEnum.MICROSOFT_CALENDAR)).toBe(false);
    });
  });
});
