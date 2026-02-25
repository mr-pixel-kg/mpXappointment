import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { AuditService } from '../../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../../audit/constants/audit.constants';
import { PluginEventType } from '../../constants/plugin.constants';
import type { AppointmentEventData } from '../interfaces/event-handler.interface';
import type {
  EventData,
  PluginEventPayload,
  RegisteredEventHandler,
} from '../interfaces/event-handler.interface';
import { PluginConfigService } from './plugin-config.service';
import { PluginDataService } from './plugin-data.service';
import { PluginDiscoveryService } from './plugin-discovery.service';
import { PluginContextFactory } from './plugin-context.factory';
import { PluginLifecycleService } from './plugin-lifecycle.service';

@Injectable()
export class EventDispatcherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventDispatcherService.name);
  private readonly handlers = new Map<PluginEventType, RegisteredEventHandler[]>();
  private readonly boundListeners = new Map<
    PluginEventType,
    (payload: PluginEventPayload) => void
  >();

  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly pluginConfigService: PluginConfigService,
    private readonly pluginDataService: PluginDataService,
    private readonly auditService: AuditService,
    private readonly pluginDiscoveryService: PluginDiscoveryService,
    private readonly pluginContextFactory: PluginContextFactory,
    private readonly lifecycleService: PluginLifecycleService,
  ) {}

  onModuleInit(): void {
    const { eventHandlers } = this.pluginDiscoveryService.getComponents();

    for (const [pluginId, handlers] of eventHandlers) {
      for (const handler of handlers) {
        for (const eventType of handler.metadata.events) {
          const existing = this.handlers.get(eventType) || [];
          existing.push({ metadata: handler.metadata, instance: handler.instance });
          this.handlers.set(eventType, existing);
        }
      }
      this.logger.log(
        `Discovered event handler: ${pluginId} for events: ${handlers.flatMap((h) => h.metadata.events).join(', ')}`,
      );
    }

    this.setupEventListeners();

    this.logger.log(
      `Event handler discovery complete. Found handlers for ${this.handlers.size} event type(s).`,
    );
  }

  onModuleDestroy(): void {
    for (const [eventType, listener] of this.boundListeners) {
      this.eventEmitter.off(eventType, listener);
    }
    this.boundListeners.clear();
    this.handlers.clear();
    this.logger.log('Event dispatcher cleaned up');
  }

  private setupEventListeners(): void {
    for (const eventType of Object.values(PluginEventType)) {
      const listener = (payload: PluginEventPayload): void => {
        void this.handleEvent(eventType, payload).catch((error: unknown) => {
          const err = error instanceof Error ? error : new Error('Unknown error');
          this.logger.error(`Event handling failed for ${eventType}: ${err.message}`, err.stack);
        });
      };
      this.boundListeners.set(eventType, listener);
      this.eventEmitter.on(eventType, listener);
      this.logger.debug(`Listening for event: ${eventType}`);
    }
  }

  emit<T>(eventType: PluginEventType, data: EventData<T>): void {
    const payload: PluginEventPayload<T> = {
      eventType,
      timestamp: new Date(),
      organizationId: data.organizationId,
      calendarId: data.calendarId,
      data: data.data,
      actor: data.actor,
    };

    this.logger.debug(
      `Emitting event ${eventType} for org=${data.organizationId}, calendar=${data.calendarId || 'none'}`,
    );

    this.eventEmitter.emit(eventType, payload);
  }

  private async handleEvent(
    eventType: PluginEventType,
    payload: PluginEventPayload,
  ): Promise<void> {
    const handlers = this.handlers.get(eventType) || [];

    if (handlers.length === 0) {
      this.logger.debug(`No handlers registered for event: ${eventType}`);
      return;
    }

    this.logger.debug(`Processing ${eventType} with ${handlers.length} handler(s)`);

    for (const handler of handlers) {
      await this.invokeHandler(handler, payload);
    }
  }

  private async invokeHandler(
    handler: RegisteredEventHandler,
    payload: PluginEventPayload,
  ): Promise<void> {
    const { metadata, instance } = handler;

    if (!this.lifecycleService.isReady(metadata.pluginId)) {
      this.logger.warn(
        `Skipping handler for ${metadata.pluginId}: plugin not ready (state: ${this.lifecycleService.getState(metadata.pluginId)})`,
      );
      return;
    }

    const config = await this.pluginConfigService.getEffectiveConfig(
      metadata.pluginId,
      payload.organizationId,
      payload.calendarId,
    );

    if (!config) {
      this.logger.debug(
        `Plugin ${metadata.pluginId} not enabled for org=${payload.organizationId}, calendar=${payload.calendarId || 'none'}`,
      );
      return;
    }

    const context = this.pluginContextFactory.create({
      pluginId: metadata.pluginId,
      organizationId: payload.organizationId,
      calendarId: payload.calendarId,
      config: config.config,
    });

    try {
      this.logger.debug(`Invoking handler ${metadata.pluginId} for ${payload.eventType}`);
      const result = await instance.handle(payload, context);

      if (result.success && result.externalId) {
        const eventData = payload.data as AppointmentEventData;
        if (eventData?.appointment?.id) {
          await this.pluginDataService.set(
            metadata.pluginId,
            eventData.appointment.id,
            'externalId',
            result.externalId,
          );
        }
      }

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.PLUGIN.EXECUTED,
        resourceType: 'plugin',
        resourceId: metadata.pluginId,
        status: result.success ? AuditStatus.SUCCESS : AuditStatus.FAILURE,
        metadata: {
          pluginId: metadata.pluginId,
          eventType: payload.eventType,
          organizationId: payload.organizationId,
          calendarId: payload.calendarId,
          externalId: result.externalId,
          error: result.error,
        },
      });

      if (!result.success) {
        this.logger.warn(`Handler ${metadata.pluginId} returned failure: ${result.error}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Handler ${metadata.pluginId} threw error: ${errorMessage}`, error);

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.PLUGIN.FAILED,
        resourceType: 'plugin',
        resourceId: metadata.pluginId,
        status: AuditStatus.FAILURE,
        metadata: {
          pluginId: metadata.pluginId,
          eventType: payload.eventType,
          organizationId: payload.organizationId,
          calendarId: payload.calendarId,
          error: errorMessage,
        },
      });
    }
  }
}
