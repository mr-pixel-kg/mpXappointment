import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsObject, IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCalendarDto {
  @ApiProperty({ description: 'Name of the calendar', maxLength: 255 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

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
}
