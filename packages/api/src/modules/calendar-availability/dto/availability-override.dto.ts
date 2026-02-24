import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Expose } from 'class-transformer';

const NAIVE_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

export class CreateOverrideDto {
  @ApiProperty({
    example: '2025-12-25T09:00:00',
    description: 'Start timestamp in naive local time (YYYY-MM-DDTHH:MM:SS, no timezone suffix)',
  })
  @Matches(NAIVE_DATETIME_REGEX, {
    message: 'startAt must be in format YYYY-MM-DDTHH:MM:SS (e.g., 2025-12-25T09:00:00)',
  })
  startAt: string;

  @ApiProperty({
    example: '2025-12-25T17:00:00',
    description: 'End timestamp in naive local time (YYYY-MM-DDTHH:MM:SS, no timezone suffix)',
  })
  @Matches(NAIVE_DATETIME_REGEX, {
    message: 'endAt must be in format YYYY-MM-DDTHH:MM:SS (e.g., 2025-12-25T17:00:00)',
  })
  endAt: string;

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
    example: '2025-12-25T09:00:00',
    description: 'Naive local time in calendar timezone (YYYY-MM-DDTHH:MM:SS)',
  })
  @Expose()
  startAt: string;

  @ApiProperty({
    example: '2025-12-25T17:00:00',
    description: 'Naive local time in calendar timezone (YYYY-MM-DDTHH:MM:SS)',
  })
  @Expose()
  endAt: string;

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
