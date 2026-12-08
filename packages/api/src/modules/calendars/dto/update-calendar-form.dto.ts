import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class UpdateCalendarFormDto {
  @ApiPropertyOptional({
    description: 'Custom slug for this calendar-form combination',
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

  @ApiPropertyOptional({ description: 'Whether this calendar-form is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Whether appointments booked via this form require confirmation',
  })
  @IsOptional()
  @IsBoolean()
  confirmationRequired?: boolean;

  @ApiPropertyOptional({
    description:
      'Whether this booking link is promoted to all organization members, even when the calendar is private',
  })
  @IsOptional()
  @IsBoolean()
  isPromoted?: boolean;

  @ApiPropertyOptional({
    description: 'Override for buffer before each appointment (minutes). null = inherit calendar.',
    minimum: 0,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  bufferBeforeMin?: number | null;

  @ApiPropertyOptional({
    description: 'Override for buffer after each appointment (minutes). null = inherit calendar.',
    minimum: 0,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  bufferAfterMin?: number | null;

  @ApiPropertyOptional({
    description: 'Override for minimum booking notice (minutes). null = inherit calendar.',
    minimum: 0,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  minBookingNoticeMin?: number | null;

  @ApiPropertyOptional({
    description: 'Override for booking horizon (days). null = inherit calendar.',
    minimum: 0,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  maxAdvanceBookingDays?: number | null;

  @ApiPropertyOptional({
    description: 'Override for self-cancellation. null = inherit calendar.',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsBoolean()
  allowCancellation?: boolean | null;

  @ApiPropertyOptional({
    description: 'Override for cancellation cutoff (minutes). null = inherit calendar.',
    minimum: 0,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  cancellationCutoffMin?: number | null;
}
