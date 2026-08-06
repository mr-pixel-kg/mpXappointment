import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

import { CalendarInfoDto, SchedulingPolicyDto } from './public-availability-response.dto';

export class PublicDayAvailabilityQueryDto {
  @ApiProperty({
    description: 'Start date for availability range (ISO8601 date)',
    example: '2025-01-15',
    type: String,
    format: 'date',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    description: 'End date for availability range (ISO8601 date)',
    example: '2025-06-15',
    type: String,
    format: 'date',
  })
  @IsDateString()
  endDate: string;
}

export class AvailabilityDayDto {
  @ApiProperty({
    description: 'Date (YYYY-MM-DD)',
    example: '2025-01-15',
    type: String,
  })
  date: string;

  @ApiProperty({
    description: 'Whether the weekly schedule or an availability override covers this day',
    example: true,
  })
  hasSchedule: boolean;

  @ApiProperty({
    description: 'Whether every availability window on this day is completely free',
    example: true,
  })
  available: boolean;

  @ApiProperty({
    description: 'Whether a booking may start on this day (booking notice and horizon applied)',
    example: true,
  })
  startAllowed: boolean;

  @ApiProperty({
    description: 'Start of the first availability window (ISO8601 UTC)',
    example: '2025-01-15T09:00:00.000Z',
    type: String,
    nullable: true,
  })
  windowStart: string | null;

  @ApiProperty({
    description: 'End of the last availability window (ISO8601 UTC)',
    example: '2025-01-15T17:00:00.000Z',
    type: String,
    nullable: true,
  })
  windowEnd: string | null;
}

export class PublicDayAvailabilityResponseDto {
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
    example: '2025-06-15',
    type: String,
  })
  endDate: string;

  @ApiProperty({
    description: 'Per-day availability for the requested range',
    type: [AvailabilityDayDto],
  })
  days: AvailabilityDayDto[];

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
