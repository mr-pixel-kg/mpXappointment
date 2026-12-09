import { PluginEventType } from '../../constants/plugin.constants';
import type { PluginContext } from './plugin-context.interface';

export type {
  AppointmentEventData,
  AppointmentFormSubmission,
  AppointmentGroupEventData,
  AppointmentGroupParticipant,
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

export type EventData<T = unknown> = Omit<PluginEventPayload<T>, 'eventType' | 'timestamp'>;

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
  isCalendarSyncActive?(context: PluginContext<TConfig>): Promise<boolean>;
  resolveCalendarAccountEmail?(context: PluginContext<TConfig>): Promise<string | null>;
}
