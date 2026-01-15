import type { AppointmentStatus, AttendeeInfo } from './appointment.types';
import type { SubmissionMetadata } from './form-submission.types';

export interface PublicBookingSubmitDto {
  data: Record<string, unknown>;
  metadata?: SubmissionMetadata;
}

export interface PublicBookingFormResponseDto {
  id: string;
  slug: string;
  calendar: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
  };
  confirmationRequired: boolean;
  form: {
    id: string;
    name: string;
    description: string | null;
    schema: Record<string, unknown> | null;
  };
  settings: Record<string, unknown> | null;
}

export interface PublicBookingSubmissionResponseDto {
  submissionId: string;
  appointmentId: string | null;
  status: AppointmentStatus;
  message: string;
  confirmationToken?: string;
  cancellationToken?: string;
}

export interface PublicAppointmentResponseDto {
  id: string;
  calendarName: string;
  start: Date;
  end: Date;
  status: AppointmentStatus;
  attendeeInfo: AttendeeInfo | null;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
}
