import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsHexColor,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';

export class CreateCalendarDto {
  @ApiProperty({ example: 'Team Meetings', minLength: 1, maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  @Transform(({ value }: { value: string }) => value?.trim())
  name: string;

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
}
