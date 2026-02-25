import type { Appointment } from '../../../appointments/entities/appointment.entity';
import type { Calendar } from '../../../calendars/entities/calendar.entity';
import type {
  ExtractedFields,
  SubmissionMetadata,
} from '../../../forms/entities/form-submission.entity';
import { PluginEventType, PluginIdEnum } from '../../constants/plugin.constants';
import type { EventHandlerMetadata } from '../decorators/event-handler.decorator';
import type { PluginContext } from './plugin-context.interface';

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

export interface AppointmentFormSubmission {
  id: string;
  data: Record<string, unknown>;
  extractedFields: ExtractedFields | null;
  metadata: SubmissionMetadata | null;
}

export interface AppointmentCalendarForm {
  id: string;
  name: string;
  slotDuration?: number;
}

export interface AppointmentOrganization {
  id: string;
  name: string;
}

export interface AppointmentUrls {
  confirmationUrl?: string;
  cancellationUrl?: string;
  dashboardUrl?: string;
}

export interface AppointmentEventData {
  appointment: Appointment;
  calendar: Calendar;
  reason?: string;
  formSubmission?: AppointmentFormSubmission;
  calendarForm?: AppointmentCalendarForm;
  organization?: AppointmentOrganization;
  urls?: AppointmentUrls;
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

export interface RegisteredEventHandler {
  metadata: EventHandlerMetadata;
  instance: IPluginEventHandler;
}
