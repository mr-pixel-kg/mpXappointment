import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsHexColor,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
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
}
