import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { AuditService } from '../../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../../audit/constants/audit.constants';
import {
  DataProviderType,
  PluginEventType,
  PluginIdEnum,
  PluginStatus,
} from '../../constants/plugin.constants';
import type {
  AppointmentEventData,
  EventData,
  EventHandlerResult,
  IPluginEventHandler,
  PluginEventPayload,
} from '../interfaces/event-handler.interface';
import type {
  AvailableWindow,
  BusySlot,
  ExternalAvailabilityResult,
  ExternalProviderFailure,
} from '../interfaces/data-provider.interface';
import type {
  HealthCheckResult,
  PluginHealthStatus,
} from '../interfaces/health-provider.interface';
import type { PluginContext } from '../interfaces/plugin-context.interface';
import { PluginConfigService } from './plugin-config.service';
import { PluginContextFactory } from './plugin-context.factory';
import { PluginDataService } from './plugin-data.service';
import { PluginRegistryService } from './plugin-registry.service';

const DEFAULT_HEALTH_TIMEOUT = 5000;

export interface EventHandlerOutcome {
  pluginId: PluginIdEnum;
  status: 'succeeded' | 'skipped' | 'unavailable' | 'failed';
  error?: string;
}

@Injectable()
export class PluginInvokerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PluginInvokerService.name);
  private readonly boundListeners = new Map<
    PluginEventType,
    (payload: PluginEventPayload) => void
  >();

  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly registry: PluginRegistryService,
    private readonly configService: PluginConfigService,
    private readonly contextFactory: PluginContextFactory,
    private readonly dataService: PluginDataService,
    private readonly auditService: AuditService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.loadAllPlugins();
    this.setupEventListeners();

    const handlerCount = Object.values(PluginEventType).filter(
      (et) => this.registry.getEventHandlersForEvent(et).length > 0,
    ).length;
    this.logger.log(
      `Event listeners ready. Handlers registered for ${handlerCount} event type(s).`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    for (const [eventType, listener] of this.boundListeners) {
      this.eventEmitter.off(eventType, listener);
    }
    this.boundListeners.clear();
    this.logger.log('Event listeners cleaned up');

    const plugins = this.registry.getAllPlugins().reverse();
    for (const reg of plugins) {
      if (reg.status !== PluginStatus.READY) continue;
      try {
        if (reg.instance.onUnload) {
          const ctx = this.contextFactory.create({
            pluginId: reg.pluginId,
            organizationId: '',
            config: {},
          });
          await reg.instance.onUnload(ctx);
        }
        this.logger.log(`Plugin ${reg.pluginId} unloaded`);
      } catch (error) {
        this.logger.error(`Plugin ${reg.pluginId} failed to unload`, error);
      }
    }
  }

  private async loadAllPlugins(): Promise<void> {
    for (const reg of this.registry.getAllPlugins()) {
      try {
        if (reg.instance.onLoad) {
          const ctx = this.contextFactory.create({
            pluginId: reg.pluginId,
            organizationId: '',
            config: {},
          });
          await reg.instance.onLoad(ctx);
        }
        this.registry.markReady(reg.pluginId);
        this.logger.log(`Plugin ${reg.pluginId} loaded and ready`);
      } catch (error) {
        this.registry.markError(reg.pluginId);
        this.logger.error(`Plugin ${reg.pluginId} failed to load`, error);
      }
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

  async dispatchEvent<T>(
    eventType: PluginEventType,
    data: EventData<T>,
    skipPluginIds: readonly PluginIdEnum[] = [],
  ): Promise<EventHandlerOutcome[]> {
    const payload: PluginEventPayload<T> = {
      eventType,
      timestamp: new Date(),
      organizationId: data.organizationId,
      calendarId: data.calendarId,
      data: data.data,
      actor: data.actor,
    };

    const handlers = this.registry
      .getEventHandlersForEvent(eventType)
      .filter((handler) => !skipPluginIds.includes(handler.metadata.pluginId));

    const outcomes: EventHandlerOutcome[] = [];
    for (const handler of handlers) {
      outcomes.push(await this.invokeEventHandler(handler.metadata.pluginId, handler, payload));
    }
    return outcomes;
  }

  async hasConnectedCalendarSync(organizationId: string, calendarId: string): Promise<boolean> {
    const handlers = this.registry
      .getEventHandlersForEvent(PluginEventType.APPOINTMENT_CREATED)
      .filter((handler) => typeof handler.instance.isCalendarSyncActive === 'function');

    for (const handler of handlers) {
      try {
        const active = await this.invokeWithContext(
          handler.metadata.pluginId,
          organizationId,
          calendarId,
          (ctx) => handler.instance.isCalendarSyncActive!(ctx),
        );
        if (active) return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(
          `Could not check calendar sync of ${handler.metadata.pluginId} for calendar ${calendarId}: ${message}`,
        );
      }
    }
    return false;
  }

  async resolveCalendarAccountEmails(
    organizationId: string,
    calendarId: string,
  ): Promise<string[]> {
    const handlers = this.registry
      .getEventHandlersForEvent(PluginEventType.APPOINTMENT_CREATED)
      .filter((handler) => typeof handler.instance.resolveCalendarAccountEmail === 'function');

    const emails: string[] = [];
    for (const handler of handlers) {
      try {
        const email = await this.invokeWithContext(
          handler.metadata.pluginId,
          organizationId,
          calendarId,
          (ctx) => handler.instance.resolveCalendarAccountEmail!(ctx),
        );
        if (email) emails.push(email);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(
          `Could not resolve the account email of ${handler.metadata.pluginId} for calendar ${calendarId}: ${message}`,
        );
      }
    }
    return emails;
  }

  async handleEventAndWait<T>(eventType: PluginEventType, data: EventData<T>): Promise<void> {
    const payload: PluginEventPayload<T> = {
      eventType,
      timestamp: new Date(),
      organizationId: data.organizationId,
      calendarId: data.calendarId,
      data: data.data,
      actor: data.actor,
    };

    this.logger.debug(
      `Handling event (awaited) ${eventType} for org=${data.organizationId}, calendar=${data.calendarId || 'none'}`,
    );

    await this.handleEvent(eventType, payload);
  }

  async getExternalBusySlots(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<ExternalAvailabilityResult<BusySlot>> {
    const providers = this.registry.getDataProviders(DataProviderType.CALENDAR_AVAILABILITY);
    if (providers.length === 0) return { items: [], failures: [] };

    const settled = await Promise.allSettled(
      providers.map((provider) =>
        this.invokeWithContext(
          provider.metadata.pluginId,
          organizationId,
          calendarId,
          async (ctx) => {
            this.logger.debug(
              `Fetching busy slots from ${provider.metadata.pluginId} for ${start.toISOString()} to ${end.toISOString()}`,
            );
            const busySlots = await provider.instance.getBusySlots(ctx, start, end);
            this.logger.debug(
              `Provider ${provider.metadata.pluginId} returned ${busySlots.length} busy slot(s)`,
            );
            return busySlots;
          },
        ),
      ),
    );

    return this.collectSettled(providers, settled);
  }

  async getExternalAvailableWindows(
    organizationId: string,
    calendarId: string,
    start: Date,
    end: Date,
  ): Promise<ExternalAvailabilityResult<AvailableWindow>> {
    const providers = this.registry
      .getDataProviders(DataProviderType.CALENDAR_AVAILABILITY)
      .filter((provider) => typeof provider.instance.getAvailableWindows === 'function');

    if (providers.length === 0) return { items: [], failures: [] };

    const settled = await Promise.allSettled(
      providers.map((provider) =>
        this.invokeWithContext(
          provider.metadata.pluginId,
          organizationId,
          calendarId,
          async (ctx) => {
            this.logger.debug(
              `Fetching available windows from ${provider.metadata.pluginId} for ${start.toISOString()} to ${end.toISOString()}`,
            );
            const availableWindows = await provider.instance.getAvailableWindows!(ctx, start, end);
            this.logger.debug(
              `Provider ${provider.metadata.pluginId} returned ${availableWindows.length} available window(s)`,
            );
            return availableWindows;
          },
        ),
      ),
    );

    return this.collectSettled(providers, settled);
  }

  private collectSettled<T>(
    providers: Array<{ metadata: { pluginId: PluginIdEnum } }>,
    settled: Array<PromiseSettledResult<T[] | null>>,
  ): ExternalAvailabilityResult<T> {
    const items: T[] = [];
    const failures: ExternalProviderFailure[] = [];

    settled.forEach((result, index) => {
      const pluginId = providers[index].metadata.pluginId;

      if (result.status === 'fulfilled') {
        if (result.value) items.push(...result.value);
        return;
      }

      const error =
        result.reason instanceof Error ? result.reason : new Error('Unknown provider error');

      this.logger.error(
        `Calendar availability provider ${pluginId} failed: ${error.message}`,
        error.stack,
      );

      failures.push({ pluginId, error });
    });

    return { items, failures };
  }

  hasHealthProviders(): boolean {
    return this.registry.getHealthProviders().length > 0;
  }

  async checkAllHealth(): Promise<HealthCheckResult[]> {
    const providers = this.registry.getHealthProviders();
    return Promise.all(providers.map((p) => this.checkOneHealth(p.pluginId, p.provider)));
  }

  getHealthProvider(pluginId: PluginIdEnum): { pluginId: PluginIdEnum; name: string } | undefined {
    const providers = this.registry.getHealthProviders();
    const found = providers.find((p) => p.pluginId === pluginId);
    if (!found) return undefined;
    return { pluginId: found.pluginId, name: found.provider.metadata.name };
  }

  async checkHealthForPlugin(pluginId: PluginIdEnum): Promise<HealthCheckResult | undefined> {
    const providers = this.registry.getHealthProviders();
    const found = providers.find((p) => p.pluginId === pluginId);
    if (!found) return undefined;
    return this.checkOneHealth(found.pluginId, found.provider);
  }

  private async invokeWithContext<T>(
    pluginId: PluginIdEnum,
    organizationId: string,
    calendarId: string | undefined,
    fn: (ctx: PluginContext) => Promise<T>,
  ): Promise<T | null> {
    if (!this.registry.isReady(pluginId)) {
      this.logger.warn(
        `Skipping invocation for ${pluginId}: plugin not ready (state: ${this.registry.getStatus(pluginId)})`,
      );
      return null;
    }

    const config = await this.configService.getEffectiveConfig(
      pluginId,
      organizationId,
      calendarId,
    );

    if (!config) {
      this.logger.debug(
        `Plugin ${pluginId} not enabled for org=${organizationId}, calendar=${calendarId || 'none'}`,
      );
      return null;
    }

    const ctx = this.contextFactory.create({
      pluginId: config.pluginId,
      organizationId,
      calendarId,
      config: config.config,
    });

    return fn(ctx);
  }

  private async isEnabledFor(
    pluginId: PluginIdEnum,
    organizationId: string,
    calendarId: string | undefined,
  ): Promise<boolean> {
    try {
      return !!(await this.configService.getEffectiveConfig(pluginId, organizationId, calendarId));
    } catch {
      return true;
    }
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
    }
  }

  private async handleEvent(
    eventType: PluginEventType,
    payload: PluginEventPayload,
  ): Promise<void> {
    const handlers = this.registry.getEventHandlersForEvent(eventType);

    if (handlers.length === 0) {
      this.logger.debug(`No handlers registered for event: ${eventType}`);
      return;
    }

    this.logger.debug(`Processing ${eventType} with ${handlers.length} handler(s)`);

    for (const handler of handlers) {
      await this.invokeEventHandler(handler.metadata.pluginId, handler, payload);
    }
  }

  private async invokeEventHandler(
    pluginId: PluginIdEnum,
    handler: { metadata: { pluginId: PluginIdEnum }; instance: IPluginEventHandler },
    payload: PluginEventPayload,
  ): Promise<EventHandlerOutcome> {
    if (!this.registry.isReady(pluginId)) {
      if (!(await this.isEnabledFor(pluginId, payload.organizationId, payload.calendarId))) {
        return { pluginId, status: 'skipped' };
      }
      this.logger.warn(
        `Skipping handler ${pluginId}: plugin not ready (state: ${this.registry.getStatus(pluginId)})`,
      );
      return { pluginId, status: 'unavailable', error: 'Plugin not ready' };
    }

    try {
      const handlerResult = await this.invokeWithContext<EventHandlerResult>(
        pluginId,
        payload.organizationId,
        payload.calendarId,
        (ctx) => {
          this.logger.debug(`Invoking handler ${pluginId} for ${payload.eventType}`);
          return handler.instance.handle(payload, ctx);
        },
      );

      if (handlerResult === null) return { pluginId, status: 'skipped' };

      if (handlerResult.success && handlerResult.externalId) {
        const eventData = payload.data as AppointmentEventData;
        if (eventData?.appointment?.id) {
          await this.dataService.set(
            pluginId,
            eventData.appointment.id,
            'externalId',
            handlerResult.externalId,
          );
        }
      }

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.PLUGIN.EXECUTED,
        resourceType: 'plugin',
        resourceId: pluginId,
        status: handlerResult.success ? AuditStatus.SUCCESS : AuditStatus.FAILURE,
        metadata: {
          pluginId,
          eventType: payload.eventType,
          organizationId: payload.organizationId,
          calendarId: payload.calendarId,
          externalId: handlerResult.externalId,
          error: handlerResult.error,
        },
      });

      if (!handlerResult.success) {
        this.logger.warn(`Handler ${pluginId} returned failure: ${handlerResult.error}`);
        return { pluginId, status: 'failed', error: handlerResult.error };
      }

      return { pluginId, status: 'succeeded' };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Handler ${pluginId} threw error: ${errorMessage}`, error);

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.PLUGIN.FAILED,
        resourceType: 'plugin',
        resourceId: pluginId,
        status: AuditStatus.FAILURE,
        metadata: {
          pluginId,
          eventType: payload.eventType,
          organizationId: payload.organizationId,
          calendarId: payload.calendarId,
          error: errorMessage,
        },
      });

      return { pluginId, status: 'failed', error: errorMessage };
    }
  }

  private async checkOneHealth(
    pluginId: PluginIdEnum,
    provider: {
      metadata: { pluginId: PluginIdEnum; name: string; timeout?: number };
      instance: { checkHealth(): Promise<PluginHealthStatus> };
    },
  ): Promise<HealthCheckResult> {
    if (!this.registry.isReady(pluginId)) {
      return {
        pluginId,
        name: provider.metadata.name,
        status: {
          healthy: false,
          message: `Plugin not ready (state: ${this.registry.getStatus(pluginId)})`,
        },
      };
    }

    const timeout = provider.metadata.timeout || DEFAULT_HEALTH_TIMEOUT;

    try {
      const status = await Promise.race([
        provider.instance.checkHealth(),
        new Promise<PluginHealthStatus>((_, reject) =>
          setTimeout(() => reject(new Error('Health check timed out')), timeout),
        ),
      ]);

      return { pluginId, name: provider.metadata.name, status };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Health check failed for ${provider.metadata.name}: ${message}`);
      return {
        pluginId,
        name: provider.metadata.name,
        status: { healthy: false, message },
      };
    }
  }
}
