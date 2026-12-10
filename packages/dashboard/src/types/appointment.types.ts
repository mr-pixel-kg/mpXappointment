export const AppointmentStatus = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
} as const;

export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export interface AttendeeInfo {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  salutation?: string;
  company?: string;
  jobTitle?: string;
  website?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  country?: string;
}

export const AppointmentTimeKind = {
  TIMED: 'timed',
  ALL_DAY: 'all_day',
} as const;

export type AppointmentTimeKind = (typeof AppointmentTimeKind)[keyof typeof AppointmentTimeKind];

export const AppointmentGroupRole = {
  HOST: 'host',
  PARTICIPANT: 'participant',
} as const;

export type AppointmentGroupRole = (typeof AppointmentGroupRole)[keyof typeof AppointmentGroupRole];

export interface AppointmentGroupMemberDto {
  appointmentId: string;
  calendarId: string;
  calendarName: string;
  role: AppointmentGroupRole;
  status: AppointmentStatus;
}

export interface AppointmentGroupDto {
  id: string;
  role: AppointmentGroupRole;
  linkId: string | null;
  title: string | null;
  members: AppointmentGroupMemberDto[];
}

export interface AppointmentResponseDto {
  id: string;
  calendarId: string;
  start: Date;
  end: Date;
  timeKind: AppointmentTimeKind;
  startDate: string | null;
  endDate: string | null;
  status: AppointmentStatus;
  attendeeInfo: AttendeeInfo | null;
  submissionId: string | null;
  cancellationReason: string | null;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  group: AppointmentGroupDto | null;
}

export interface AppointmentQueryDto {
  page?: number;
  limit?: number;
  status?: AppointmentStatus;
  startDate?: string;
  endDate?: string;
}

export interface CancelAppointmentDto {
  reason?: string;
}
