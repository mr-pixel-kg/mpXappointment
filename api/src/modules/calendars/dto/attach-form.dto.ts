import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class AttachFormDto {
  @ApiProperty({ description: 'Form ID to attach', format: 'uuid' })
  @IsUUID()
  formId: string;

  @ApiPropertyOptional({
    description: 'Custom slug for this calendar-form combination (for frontend URLs)',
    minLength: 2,
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must be lowercase alphanumeric with hyphens only',
  })
  slug?: string;

  @ApiPropertyOptional({ description: 'Whether this calendar-form is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Whether appointments booked via this form require confirmation',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  confirmationRequired?: boolean;
}
