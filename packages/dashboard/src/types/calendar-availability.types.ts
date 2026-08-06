export const DayOfWeek = {
  SUNDAY: 'sunday',
  MONDAY: 'monday',
  TUESDAY: 'tuesday',
  WEDNESDAY: 'wednesday',
  THURSDAY: 'thursday',
  FRIDAY: 'friday',
  SATURDAY: 'saturday',
} as const;

export type DayOfWeek = (typeof DayOfWeek)[keyof typeof DayOfWeek];

export interface AvailabilitySchedule {
  id: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  createdAt: string;
}

export interface CreateScheduleDto {
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
}

export interface BulkSetSchedulesDto {
  schedules: CreateScheduleDto[];
}

export const AvailabilityOverrideTimeKind = {
  TIMED: 'timed',
  ALL_DAY: 'all_day',
} as const;

export type AvailabilityOverrideTimeKind =
  (typeof AvailabilityOverrideTimeKind)[keyof typeof AvailabilityOverrideTimeKind];

export interface AvailabilityOverride {
  id: string;
  timeKind: AvailabilityOverrideTimeKind;
  startAt: string | null;
  endAt: string | null;
  startDate: string | null;
  endDate: string | null;
  isAvailable: boolean;
  title: string | null;
  createdAt: string;
}

export interface CreateOverrideDto {
  startAt?: string;
  endAt?: string;
  startDate?: string;
  endDate?: string;
  isAvailable: boolean;
  title?: string;
}

export interface UpdateOverrideDto {
  startAt?: string;
  endAt?: string;
  startDate?: string;
  endDate?: string;
  isAvailable?: boolean;
  title?: string;
}

export interface GetOverridesQueryDto {
  startDate?: string;
  endDate?: string;
}
