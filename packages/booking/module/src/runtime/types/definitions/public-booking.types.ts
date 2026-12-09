import type { AppointmentStatus, AppointmentTimeKind, AttendeeInfo } from './appointment.types';
import type { FormSchema } from './form.types';

export interface PublicBookingSubmitDto {
  data: Record<string, unknown>;
  metadata?: SubmissionMetadata;
}

export interface SubmissionMetadata {
  locale?: string;
  timezone?: string;
  referrer?: string;
  bookingInstanceId?: string;
  presetToken?: string;
}

export interface PublicBookingFormResponseDto {
  id: string;
  slug: string;
  organization: {
    slug: string;
  };
  calendar: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    avatarUrl: string | null;
  };
  confirmationRequired: boolean;
  form: {
    id: string;
    name: string;
    description: string | null;
    schema: FormSchema | null;
    browserTitle: string | null;
    faviconUrl: string | null;
    stepper: boolean;
  };
}

export interface PublicBookingSubmissionResponseDto {
  submissionId: string;
  appointmentId: string | null;
  status: AppointmentStatus;
  message: string;
  confirmationToken?: string;
  cancellationToken?: string;
}

export type GroupBookingTitleMode = 'auto' | 'custom';

export interface PublicGroupMemberDto {
  name: string;
  avatarUrl: string | null;
  color: string | null;
  isHost: boolean;
}

export interface PublicGroupInfoDto {
  titleMode: GroupBookingTitleMode;
  customTitle: string | null;
  description: string | null;
  showAvatars: boolean;
  members: PublicGroupMemberDto[];
}

export interface PublicGroupBookingResponseDto extends PublicBookingFormResponseDto {
  token: string;
  group: PublicGroupInfoDto;
}

export interface PublicGroupBookingSubmissionResponseDto
  extends PublicBookingSubmissionResponseDto {
  groupId: string;
}

export interface PublicAppointmentGroupDto {
  title: string;
  memberNames: string[];
}

export type BookingSource =
  | { kind: 'form'; calendarFormId: string }
  | { kind: 'group'; token: string };

export interface SchedulingPolicyDto {
  bufferBeforeMin: number;
  bufferAfterMin: number;
  minBookingNoticeMin: number;
  maxAdvanceBookingDays: number | null;
  allowCancellation: boolean;
  cancellationCutoffMin: number | null;
}

export interface PublicAppointmentResponseDto {
  id: string;
  calendarName: string;
  start: Date;
  end: Date;
  timeKind: AppointmentTimeKind;
  startDate: string | null;
  endDate: string | null;
  status: AppointmentStatus;
  attendeeInfo: AttendeeInfo | null;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  policy?: SchedulingPolicyDto;
  group?: PublicAppointmentGroupDto | null;
}

export interface PublicAvailabilityQueryDto {
  startDate: string;
  endDate: string;
  slotDuration?: number;
}

export interface AvailabilitySlotDto {
  date: string;
  start: string;
  end: string;
}

export interface WeeklyScheduleDto {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

export interface PublicAvailabilityResponseDto {
  calendar: { id: string; name: string; slug: string };
  startDate: string;
  endDate: string;
  slotDuration: number;
  weeklySchedule: WeeklyScheduleDto[];
  availableSlots: AvailabilitySlotDto[];
  policy: SchedulingPolicyDto;
  externalDataDegraded?: boolean;
}

export interface PublicDayAvailabilityQueryDto {
  startDate: string;
  endDate: string;
}

export interface AvailabilityDayDto {
  date: string;
  hasSchedule: boolean;
  available: boolean;
  startAllowed: boolean;
  windowStart: string | null;
  windowEnd: string | null;
}

export interface PublicDayAvailabilityResponseDto {
  calendar: { id: string; name: string; slug: string };
  startDate: string;
  endDate: string;
  days: AvailabilityDayDto[];
  policy: SchedulingPolicyDto;
  externalDataDegraded?: boolean;
}

export interface ResolvedFieldOverrideDto {
  fieldId: string;
  isLocked: boolean;
  value?: unknown;
}

export interface ResolvedBookingLinkPresetDto {
  calendarFormId: string;
  fields: ResolvedFieldOverrideDto[];
}
