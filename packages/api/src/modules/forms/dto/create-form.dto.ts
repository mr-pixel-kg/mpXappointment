import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsHexColor,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { FormVisibility } from '../../../common/enums/form-visibility.enum';

export class CreateFormDto {
  @ApiProperty({ example: 'Contact Form', minLength: 1, maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  @Transform(({ value }: { value: string }) => value?.trim())
  name: string;

  @ApiPropertyOptional({
    example: 'contact-form',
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

  @ApiPropertyOptional({ example: 'A form for customer inquiries', maxLength: 500 })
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
    enum: FormVisibility,
    default: FormVisibility.PRIVATE,
    description: 'Private = explicit members only, Organization = all org members can view',
  })
  @IsEnum(FormVisibility)
  @IsOptional()
  visibility?: FormVisibility = FormVisibility.PRIVATE;

  @ApiPropertyOptional({ example: true, default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'Book with {calendarName}', maxLength: 500 })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  @Transform(({ value }: { value: string }) => value?.trim())
  browserTitle?: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsBoolean()
  @IsOptional()
  stepper?: boolean;
}
