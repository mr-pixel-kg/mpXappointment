import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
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
    description: 'Whether appointments for this calendar require confirmation',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  confirmationRequired?: boolean;

  @ApiPropertyOptional({
    description: 'Tags associated with the calendar',
    type: [String],
    example: ['work', 'holidays', 'events'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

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
