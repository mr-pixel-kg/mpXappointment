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
}

export const AppointmentTimeKind = {
  TIMED: 'timed',
  ALL_DAY: 'all_day',
} as const;

export type AppointmentTimeKind = (typeof AppointmentTimeKind)[keyof typeof AppointmentTimeKind];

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
