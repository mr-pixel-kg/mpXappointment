import type { Appointment } from '../../../appointments/entities/appointment.entity';
import type { AppointmentGroupRole } from '../../../appointments/enums/appointment-group-role.enum';
import type { Calendar } from '../../../calendars/entities/calendar.entity';
import type {
  ExtractedFields,
  SubmissionMetadata,
} from '../../../forms/entities/form-submission.entity';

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

export interface AppointmentGroupParticipant {
  appointmentId: string;
  calendarId: string;
  name: string;
  emails: string[];
}

export interface AppointmentGroupEventData {
  id: string;
  role: AppointmentGroupRole;
  title: string;
  hostCalendarId: string;
  hostSyncConnected: boolean;
  memberNames: string[];
  participants: AppointmentGroupParticipant[];
}

export interface AppointmentEventData {
  appointment: Appointment;
  calendar: Calendar;
  reason?: string;
  formSubmission?: AppointmentFormSubmission;
  calendarForm?: AppointmentCalendarForm;
  organization?: AppointmentOrganization;
  urls?: AppointmentUrls;
  group?: AppointmentGroupEventData;
}
