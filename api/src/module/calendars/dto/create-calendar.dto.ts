import {
  IsString,
  IsOptional,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCalendarDto {
  @IsString()
  @ApiProperty()
  name: string;

  @IsOptional()
  @ApiProperty()
  @IsString()
  description: string;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  @ApiPropertyOptional({
    type: [String],
    description: 'Array of tags for the calendar',
    example: ['work', 'personal', 'office'],
  })
  tags?: string[];

  @IsOptional()
  @ApiProperty()
  @IsBoolean()
  isPublic: boolean;
}
