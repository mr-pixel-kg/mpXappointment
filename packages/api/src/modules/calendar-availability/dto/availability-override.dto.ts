import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Expose } from 'class-transformer';

import { AvailabilityOverrideTimeKind } from '../enums/availability-override-time-kind.enum';

const NAIVE_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateOverrideDto {
  @ApiPropertyOptional({
    example: '2025-12-25T09:00:00',
    description:
      'Start timestamp in naive local time (YYYY-MM-DDTHH:MM:SS). Required for timed overrides, omitted for all-day.',
  })
  @Matches(NAIVE_DATETIME_REGEX, {
    message: 'startAt must be in format YYYY-MM-DDTHH:MM:SS (e.g., 2025-12-25T09:00:00)',
  })
  @IsOptional()
  startAt?: string;

  @ApiPropertyOptional({
    example: '2025-12-25T17:00:00',
    description:
      'End timestamp in naive local time (YYYY-MM-DDTHH:MM:SS). Required for timed overrides, omitted for all-day.',
  })
  @Matches(NAIVE_DATETIME_REGEX, {
    message: 'endAt must be in format YYYY-MM-DDTHH:MM:SS (e.g., 2025-12-25T17:00:00)',
  })
  @IsOptional()
  endAt?: string;

  @ApiPropertyOptional({
    example: '2025-12-25',
    description: 'First all-day date (YYYY-MM-DD). Required for all-day overrides.',
  })
  @Matches(DATE_REGEX, { message: 'startDate must be in format YYYY-MM-DD (e.g., 2025-12-25)' })
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2025-12-27',
    description:
      'Exclusive end date (YYYY-MM-DD) — the day after the last all-day date. Required for all-day overrides.',
  })
  @Matches(DATE_REGEX, { message: 'endDate must be in format YYYY-MM-DD (e.g., 2025-12-27)' })
  @IsOptional()
  endDate?: string;

  @ApiProperty({
    example: false,
    description: 'true = extra availability, false = blocked time',
  })
  @IsBoolean()
  isAvailable: boolean;

  @ApiPropertyOptional({
    example: 'Christmas Holiday',
    description: 'Optional title/reason for the override',
    maxLength: 255,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  title?: string;
}

export class UpdateOverrideDto {
  @ApiPropertyOptional({
    example: '2025-12-25T09:00:00',
    description: 'Start timestamp in naive local time (YYYY-MM-DDTHH:MM:SS, no timezone suffix)',
  })
  @Matches(NAIVE_DATETIME_REGEX, {
    message: 'startAt must be in format YYYY-MM-DDTHH:MM:SS (e.g., 2025-12-25T09:00:00)',
  })
  @IsOptional()
  startAt?: string;

  @ApiPropertyOptional({
    example: '2025-12-25T17:00:00',
    description: 'End timestamp in naive local time (YYYY-MM-DDTHH:MM:SS, no timezone suffix)',
  })
  @Matches(NAIVE_DATETIME_REGEX, {
    message: 'endAt must be in format YYYY-MM-DDTHH:MM:SS (e.g., 2025-12-25T17:00:00)',
  })
  @IsOptional()
  endAt?: string;

  @ApiPropertyOptional({
    example: '2025-12-25',
    description: 'First all-day date (YYYY-MM-DD)',
  })
  @Matches(DATE_REGEX, { message: 'startDate must be in format YYYY-MM-DD (e.g., 2025-12-25)' })
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2025-12-27',
    description: 'Exclusive end date (YYYY-MM-DD) — the day after the last all-day date',
  })
  @Matches(DATE_REGEX, { message: 'endDate must be in format YYYY-MM-DD (e.g., 2025-12-27)' })
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({
    example: false,
    description: 'true = extra availability, false = blocked time',
  })
  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;

  @ApiPropertyOptional({
    example: 'Christmas Holiday',
    description: 'Optional title/reason for the override',
    maxLength: 255,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  title?: string;
}

export class GetOverridesQueryDto {
  @ApiPropertyOptional({
    example: '2025-01-01',
    description: 'Filter overrides starting from this date (YYYY-MM-DD)',
  })
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2025-12-31',
    description: 'Filter overrides ending before this date (YYYY-MM-DD)',
  })
  @IsDateString()
  @IsOptional()
  endDate?: string;
}

export class OverrideResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({
    enum: AvailabilityOverrideTimeKind,
    example: AvailabilityOverrideTimeKind.TIMED,
    description: 'Discriminator: timed overrides carry startAt/endAt, all-day carry dates',
  })
  @Expose()
  timeKind: AvailabilityOverrideTimeKind;

  @ApiProperty({
    example: '2025-12-25T09:00:00',
    nullable: true,
    description: 'Naive local time in calendar timezone (YYYY-MM-DDTHH:MM:SS), null for all-day',
  })
  @Expose()
  startAt: string | null;

  @ApiProperty({
    example: '2025-12-25T17:00:00',
    nullable: true,
    description: 'Naive local time in calendar timezone (YYYY-MM-DDTHH:MM:SS), null for all-day',
  })
  @Expose()
  endAt: string | null;

  @ApiProperty({
    example: '2025-12-25',
    nullable: true,
    description: 'First all-day date (YYYY-MM-DD), null for timed overrides',
  })
  @Expose()
  startDate: string | null;

  @ApiProperty({
    example: '2025-12-27',
    nullable: true,
    description: 'Exclusive end date (YYYY-MM-DD), null for timed overrides',
  })
  @Expose()
  endDate: string | null;

  @ApiProperty({ example: false })
  @Expose()
  isAvailable: boolean;

  @ApiProperty({ example: 'Christmas Holiday', nullable: true })
  @Expose()
  title: string | null;

  @ApiProperty()
  @Expose()
  createdAt: Date;
}
