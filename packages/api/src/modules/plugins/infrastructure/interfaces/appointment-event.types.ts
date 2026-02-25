import type { Appointment } from '../../../appointments/entities/appointment.entity';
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

export interface AppointmentEventData {
  appointment: Appointment;
  calendar: Calendar;
  reason?: string;
  formSubmission?: AppointmentFormSubmission;
  calendarForm?: AppointmentCalendarForm;
  organization?: AppointmentOrganization;
  urls?: AppointmentUrls;
}
