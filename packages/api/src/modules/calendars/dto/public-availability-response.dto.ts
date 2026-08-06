import { ApiProperty } from '@nestjs/swagger';

import { DayOfWeek } from '../../calendar-availability/enums/day-of-week.enum';

export class SchedulingPolicyDto {
  @ApiProperty({ example: 0 })
  bufferBeforeMin: number;

  @ApiProperty({ example: 0 })
  bufferAfterMin: number;

  @ApiProperty({ example: 0 })
  minBookingNoticeMin: number;

  @ApiProperty({ example: null, nullable: true, type: Number })
  maxAdvanceBookingDays: number | null;

  @ApiProperty({ example: true })
  allowCancellation: boolean;

  @ApiProperty({ example: null, nullable: true, type: Number })
  cancellationCutoffMin: number | null;
}

export class AvailabilitySlotDto {
  @ApiProperty({
    description: 'Date (YYYY-MM-DD)',
    example: '2025-01-15',
    type: String,
  })
  date: string;

  @ApiProperty({
    description: 'Slot start time (ISO8601 UTC)',
    example: '2025-01-15T09:00:00.000Z',
    type: String,
  })
  start: string;

  @ApiProperty({
    description: 'Slot end time (ISO8601 UTC)',
    example: '2025-01-15T09:30:00.000Z',
    type: String,
  })
  end: string;
}

export class WeeklyScheduleDto {
  @ApiProperty({
    description: 'Day of the week',
    enum: DayOfWeek,
    example: DayOfWeek.MONDAY,
  })
  dayOfWeek: DayOfWeek;

  @ApiProperty({
    description: 'Start time (HH:mm)',
    example: '09:00',
    type: String,
  })
  startTime: string;

  @ApiProperty({
    description: 'End time (HH:mm)',
    example: '17:00',
    type: String,
  })
  endTime: string;
}

export class CalendarInfoDto {
  @ApiProperty({
    description: 'Calendar ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  id: string;

  @ApiProperty({
    description: 'Calendar name',
    example: 'Team Meetings',
    type: String,
  })
  name: string;

  @ApiProperty({
    description: 'Calendar slug',
    example: 'team-meetings',
    type: String,
  })
  slug: string;
}

export class PublicAvailabilityResponseDto {
  @ApiProperty({
    description: 'Calendar information',
    type: CalendarInfoDto,
  })
  calendar: CalendarInfoDto;

  @ApiProperty({
    description: 'Start date of the range',
    example: '2025-01-15',
    type: String,
  })
  startDate: string;

  @ApiProperty({
    description: 'End date of the range',
    example: '2025-01-21',
    type: String,
  })
  endDate: string;

  @ApiProperty({
    description: 'Slot duration in minutes',
    example: 30,
    type: Number,
  })
  slotDuration: number;

  @ApiProperty({
    description: 'Weekly availability pattern',
    type: [WeeklyScheduleDto],
  })
  weeklySchedule: WeeklyScheduleDto[];

  @ApiProperty({
    description: 'Available time slots',
    type: [AvailabilitySlotDto],
  })
  availableSlots: AvailabilitySlotDto[];

  @ApiProperty({
    description: 'Resolved scheduling policy (calendar defaults merged with form overrides)',
    type: () => SchedulingPolicyDto,
  })
  policy: SchedulingPolicyDto;

  @ApiProperty({
    description:
      'Whether at least one connected external calendar could not be reached, meaning some busy times may be missing',
    example: false,
    type: Boolean,
  })
  externalDataDegraded: boolean;
}
