import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';

jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

import { AuditService } from '../../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../../audit/constants/audit.constants';
import { PluginEventType, PluginIdEnum } from '../../constants/plugin.constants';
import type {
  EventHandlerResult,
  IPluginEventHandler,
  PluginEventPayload,
} from '../interfaces/event-handler.interface';
import { EventDispatcherService } from './event-dispatcher.service';
import { PluginConfigService } from './plugin-config.service';
import { PluginDataService } from './plugin-data.service';
import { PluginDiscoveryService } from './plugin-discovery.service';
import { PluginContextFactory } from './plugin-context.factory';
import { PluginLifecycleService } from './plugin-lifecycle.service';

describe('EventDispatcherService', () => {
  let service: EventDispatcherService;
  let mockEventEmitter: jest.Mocked<EventEmitter2>;
  let mockPluginConfigService: jest.Mocked<PluginConfigService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockPluginDataService: jest.Mocked<PluginDataService>;
  let mockDiscoveryService: jest.Mocked<PluginDiscoveryService>;
  let mockContextFactory: jest.Mocked<PluginContextFactory>;
  let mockLifecycleService: jest.Mocked<PluginLifecycleService>;

  const mockHandlerInstance: jest.Mocked<IPluginEventHandler> = {
    handle: jest.fn(),
  };

  const mockHandlerMetadata = {
    pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
    events: [PluginEventType.APPOINTMENT_CREATED],
  };

  beforeEach(async () => {
    const handlersMap = new Map();
    handlersMap.set(PluginIdEnum.MICROSOFT_CALENDAR, [
      {
        metadata: mockHandlerMetadata,
        metatype: class TestHandler {},
        instance: mockHandlerInstance,
      },
    ]);

    mockDiscoveryService = {
      getComponents: jest.fn().mockReturnValue({
        plugins: new Map(),
        eventHandlers: handlersMap,
        dataProviders: new Map(),
        healthProviders: new Map(),
        inferredCapabilities: new Map(),
        inferredHandledEvents: new Map(),
        inferredProvidedData: new Map(),
      }),
    } as unknown as jest.Mocked<PluginDiscoveryService>;

    mockEventEmitter = {
      emit: jest.fn(),
      on: jest.fn(),
      off: jest.fn(),
    } as unknown as jest.Mocked<EventEmitter2>;

    mockPluginConfigService = {
      getEffectiveConfig: jest.fn(),
    } as unknown as jest.Mocked<PluginConfigService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    mockPluginDataService = {
      set: jest.fn().mockResolvedValue(undefined),
      get: jest.fn().mockResolvedValue(null),
      getAll: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue(undefined),
      findByValue: jest.fn().mockResolvedValue(null),
    } as unknown as jest.Mocked<PluginDataService>;

    const mockContext = {
      pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
      organizationId: 'org-1',
      calendarId: 'cal-1',
      config: { apiKey: 'test-key' },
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
    };

    mockContextFactory = {
      create: jest.fn().mockReturnValue(mockContext),
    } as unknown as jest.Mocked<PluginContextFactory>;

    mockLifecycleService = {
      isReady: jest.fn().mockReturnValue(true),
      getState: jest.fn().mockReturnValue('ready'),
    } as unknown as jest.Mocked<PluginLifecycleService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventDispatcherService,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: PluginConfigService, useValue: mockPluginConfigService },
        { provide: PluginDataService, useValue: mockPluginDataService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: PluginDiscoveryService, useValue: mockDiscoveryService },
        { provide: PluginContextFactory, useValue: mockContextFactory },
        { provide: PluginLifecycleService, useValue: mockLifecycleService },
      ],
    }).compile();

    service = module.get<EventDispatcherService>(EventDispatcherService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('onModuleInit', () => {
    it('should consume discovery service and set up event listeners', () => {
      service.onModuleInit();

      expect(mockDiscoveryService.getComponents).toHaveBeenCalled();
      expect(mockEventEmitter.on).toHaveBeenCalled();
    });

    it('should set up listeners for all PluginEventType values', () => {
      service.onModuleInit();

      const eventTypeCount = Object.values(PluginEventType).length;
      expect(mockEventEmitter.on).toHaveBeenCalledTimes(eventTypeCount);
    });
  });

  describe('onModuleDestroy', () => {
    it('should remove all event listeners and clear handler maps', () => {
      service.onModuleInit();

      service.onModuleDestroy();

      expect(mockEventEmitter.off).toHaveBeenCalled();
    });
  });

  describe('emit', () => {
    it('should construct payload with correct fields and emit event', () => {
      const eventType = PluginEventType.APPOINTMENT_CREATED;
      const data = {
        organizationId: 'org-1',
        calendarId: 'cal-1',
        data: { appointmentId: 'apt-1' },
        actor: { type: 'user' as const, userId: 'user-1' },
      };

      service.emit(eventType, data);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        eventType,
        expect.objectContaining({
          eventType,
          organizationId: 'org-1',
          calendarId: 'cal-1',
          data: { appointmentId: 'apt-1' },
          actor: { type: 'user', userId: 'user-1' },
          timestamp: expect.any(Date),
        }),
      );
    });

    it('should emit event without calendarId when not provided', () => {
      const eventType = PluginEventType.APPOINTMENT_CANCELLED;
      const data = {
        organizationId: 'org-1',
        data: { reason: 'no show' },
        actor: { type: 'system' as const },
      };

      service.emit(eventType, data);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        eventType,
        expect.objectContaining({
          eventType,
          organizationId: 'org-1',
          calendarId: undefined,
          data: { reason: 'no show' },
        }),
      );
    });
  });

  describe('handleEvent (invoked via listener)', () => {
    let capturedListener: (payload: PluginEventPayload) => void;

    const mockPayload: PluginEventPayload = {
      eventType: PluginEventType.APPOINTMENT_CREATED,
      timestamp: new Date(),
      organizationId: 'org-1',
      calendarId: 'cal-1',
      data: { appointmentId: 'apt-1' },
      actor: { type: 'user', userId: 'user-1' },
    };

    beforeEach(() => {
      mockEventEmitter.on.mockImplementation((event: string, listener: any) => {
        if (event === (PluginEventType.APPOINTMENT_CREATED as string)) {
          capturedListener = listener as (payload: PluginEventPayload) => void;
        }
        return mockEventEmitter;
      });

      service.onModuleInit();
    });

    it('should invoke handler when plugin config is found', async () => {
      const successResult: EventHandlerResult = { success: true, externalId: 'ext-1' };
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        calendarId: 'cal-1',
        config: { apiKey: 'test-key' },
        isEnabled: true,
      });
      mockHandlerInstance.handle.mockResolvedValue(successResult);

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockPluginConfigService.getEffectiveConfig).toHaveBeenCalledWith(
        PluginIdEnum.MICROSOFT_CALENDAR,
        'org-1',
        'cal-1',
      );
      expect(mockHandlerInstance.handle).toHaveBeenCalledWith(
        mockPayload,
        expect.objectContaining({
          pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
          organizationId: 'org-1',
          calendarId: 'cal-1',
          config: { apiKey: 'test-key' },
        }),
      );
    });

    it('should skip handler when plugin is not enabled (config is null)', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue(null);

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockHandlerInstance.handle).not.toHaveBeenCalled();
    });

    it('should log audit on successful handler execution', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        config: { key: 'val' },
        isEnabled: true,
      });
      mockHandlerInstance.handle.mockResolvedValue({ success: true, externalId: 'ext-123' });

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: ActorType.SYSTEM,
          eventType: EventTypes.PLUGIN.EXECUTED,
          resourceType: 'plugin',
          resourceId: PluginIdEnum.MICROSOFT_CALENDAR,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should log audit with FAILURE status when handler throws an error', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        config: {},
        isEnabled: true,
      });
      mockHandlerInstance.handle.mockRejectedValue(new Error('API connection failed'));

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: ActorType.SYSTEM,
          eventType: EventTypes.PLUGIN.FAILED,
          resourceType: 'plugin',
          resourceId: PluginIdEnum.MICROSOFT_CALENDAR,
          status: AuditStatus.FAILURE,
          metadata: expect.objectContaining({
            error: 'API connection failed',
          }),
        }),
      );
    });

    it('should log audit when handler returns a failure result', async () => {
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        config: {},
        isEnabled: true,
      });
      mockHandlerInstance.handle.mockResolvedValue({
        success: false,
        error: 'Calendar not found',
      });

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.PLUGIN.EXECUTED,
          status: AuditStatus.FAILURE,
          metadata: expect.objectContaining({
            error: 'Calendar not found',
          }),
        }),
      );
    });

    it('should skip handler when plugin is not ready', async () => {
      mockLifecycleService.isReady.mockReturnValue(false);
      mockPluginConfigService.getEffectiveConfig.mockResolvedValue({
        pluginId: PluginIdEnum.MICROSOFT_CALENDAR,
        organizationId: 'org-1',
        config: {},
        isEnabled: true,
      });

      capturedListener(mockPayload);
      await new Promise((r) => setTimeout(r, 50));

      expect(mockHandlerInstance.handle).not.toHaveBeenCalled();
    });
  });
});
