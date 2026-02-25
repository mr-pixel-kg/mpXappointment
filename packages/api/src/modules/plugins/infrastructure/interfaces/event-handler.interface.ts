import { PluginEventType } from '../../constants/plugin.constants';
import type { PluginContext } from './plugin-context.interface';

export type {
  AppointmentEventData,
  AppointmentFormSubmission,
  AppointmentCalendarForm,
  AppointmentOrganization,
  AppointmentUrls,
} from './appointment-event.types';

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

export interface IPluginEventHandler<T = unknown, TConfig = Record<string, unknown>> {
  handle(
    event: PluginEventPayload<T>,
    context: PluginContext<TConfig>,
  ): Promise<EventHandlerResult>;
}
