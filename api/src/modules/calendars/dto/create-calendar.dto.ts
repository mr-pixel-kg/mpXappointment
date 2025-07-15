import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsNumber,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCalendarDto {
  @ApiProperty({ description: 'Name of the calendar', maxLength: 255 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ description: 'Slug of the calendar' })
  @IsNotEmpty()
  @IsString()
  slug: string;


  @ApiProperty({ description: 'Name of the calendar' })
  @IsOptional()
  @IsString()
  description: string;

  @ApiPropertyOptional({
    description: 'Durations in minutes (e.g. [30, 45, 60])',
    type: [Number],
    example: [30, 45, 60],
  })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  durations?: number[];

  @ApiPropertyOptional({
    description: 'Tags associated with the calendar',
    type: [String],
    example: ['work', 'holidays', 'events'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({
    description: 'Allowed slot sizes in minutes (e.g. [15, 30, 60])',
    type: [Number],
    example: [15, 30, 60],
  })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  allowedSlotSizes?: number[];

  @ApiProperty({
    description: 'makes calendar visable for other organization members',
  })
  @IsBoolean()
  @IsOptional()
  isPublic: boolean;

  @ApiProperty({ description: 'sets if its externaly available' })
  @IsBoolean()
  @IsOptional()
  isActive: boolean;
}
