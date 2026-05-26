import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsHexColor,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import { DEFAULT_TIMEZONE } from '../../../common/types/timezone.type';
import { IsTimezone } from '../../../common/validators/is-timezone.validator';

export class CreateCalendarDto {
  @ApiProperty({ example: 'Team Meetings', minLength: 1, maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  @Transform(({ value }: { value: string }) => value?.trim())
  name: string;

  @ApiPropertyOptional({
    example: 'team-meetings',
    minLength: 1,
    maxLength: 100,
    description: 'URL-friendly identifier (auto-generated from name if not provided)',
  })
  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must contain only lowercase letters, numbers, and hyphens',
  })
  @Transform(({ value }: { value: string }) => value?.toLowerCase().trim())
  slug?: string;

  @ApiPropertyOptional({ example: 'Weekly team sync meetings', maxLength: 500 })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  @Transform(({ value }: { value: string }) => value?.trim())
  description?: string;

  @ApiPropertyOptional({ example: '#FF5733' })
  @IsHexColor()
  @IsOptional()
  color?: string;

  @ApiPropertyOptional({
    enum: CalendarVisibility,
    default: CalendarVisibility.PRIVATE,
    description: 'Private = explicit members only, Organization = all org members can view',
  })
  @IsEnum(CalendarVisibility)
  @IsOptional()
  visibility?: CalendarVisibility = CalendarVisibility.PRIVATE;

  @ApiPropertyOptional({ example: true, default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: 'Europe/Berlin',
    default: DEFAULT_TIMEZONE,
    description: 'IANA timezone identifier for this calendar',
  })
  @IsTimezone()
  @IsOptional()
  timezone?: string = DEFAULT_TIMEZONE;

  @ApiPropertyOptional({
    type: [String],
    description: 'Tag IDs to assign to this calendar',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  tagIds?: string[];

  @ApiPropertyOptional({
    description: 'Minutes blocked before each existing appointment when computing availability',
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  bufferBeforeMin?: number;

  @ApiPropertyOptional({
    description: 'Minutes blocked after each existing appointment when computing availability',
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  bufferAfterMin?: number;

  @ApiPropertyOptional({
    description: 'Earliest a booking can be made, in minutes from now (e.g. 1440 = 24h notice)',
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  minBookingNoticeMin?: number;

  @ApiPropertyOptional({
    description: 'Booking horizon in days. null = no limit.',
    minimum: 0,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  maxAdvanceBookingDays?: number | null;

  @ApiPropertyOptional({
    description: 'Whether attendees can self-cancel their booking',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  allowCancellation?: boolean;

  @ApiPropertyOptional({
    description: 'Self-cancellation window in minutes before start. null = anytime before start.',
    minimum: 0,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  cancellationCutoffMin?: number | null;
}
