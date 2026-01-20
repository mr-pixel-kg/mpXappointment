import type { Appointment } from '../../../appointments/entities/appointment.entity';
import type { Calendar } from '../../../calendars/entities/calendar.entity';
import { PluginEventType, PluginIdEnum } from '../../constants/plugin.constants';
import type { EventHandlerMetadata } from '../decorators/event-handler.decorator';

export interface EventHandlerContext {
  pluginId: PluginIdEnum;
  organizationId: string;
  calendarId?: string;
  config: Record<string, unknown>;
}

export interface EventActor {
  type: 'user' | 'token' | 'system';
  userId?: string;
}

export interface PluginEventPayload<T = unknown> {
  eventType: PluginEventType;
  timestamp: Date;
  organizationId: string;
  calendarId?: string;
  data: T;
  actor: EventActor;
}

export interface AppointmentEventData {
  appointment: Appointment;
  calendar: Calendar;
  reason?: string;
}

export interface EventData<T = unknown> {
  organizationId: string;
  calendarId?: string;
  data: T;
  actor: EventActor;
}

export interface EventHandlerResult {
  success: boolean;
  externalId?: string;
  error?: string;
}

export interface IPluginEventHandler<T = unknown> {
  handle(event: PluginEventPayload<T>, context: EventHandlerContext): Promise<EventHandlerResult>;
}

export interface RegisteredEventHandler {
  metadata: EventHandlerMetadata;
  instance: IPluginEventHandler;
}
