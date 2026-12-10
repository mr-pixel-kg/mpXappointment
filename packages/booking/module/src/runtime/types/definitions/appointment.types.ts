export const AppointmentStatus = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
} as const;

export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export const AppointmentTimeKind = {
  TIMED: 'timed',
  ALL_DAY: 'all_day',
} as const;

export type AppointmentTimeKind = (typeof AppointmentTimeKind)[keyof typeof AppointmentTimeKind];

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

export interface CancelAppointmentDto {
  reason?: string;
}
