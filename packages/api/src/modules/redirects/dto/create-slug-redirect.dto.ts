import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { SlugRedirectSegment } from '../entities/slug-redirect.entity';

export class CreateSlugRedirectDto {
  @ApiProperty({ format: 'uuid', description: 'Organization the rule belongs to' })
  @IsUUID()
  organizationId: string;

  @ApiProperty({
    enum: SlugRedirectSegment,
    description: 'URL segment the source slug replaces',
  })
  @IsEnum(SlugRedirectSegment)
  segment: SlugRedirectSegment;

  @ApiPropertyOptional({ format: 'uuid', description: 'Target calendar (calendar segment)' })
  @IsOptional()
  @IsUUID()
  targetCalendarId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Target booking form of one calendar (booking form segment)',
  })
  @IsOptional()
  @IsUUID()
  targetCalendarFormId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Target form, resolved to its booking form in each calendar (booking form segment)',
  })
  @IsOptional()
  @IsUUID()
  targetFormId?: string;

  @ApiProperty({ example: 'team', description: 'Slug that should redirect' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must contain only lowercase letters, numbers, and hyphens',
  })
  @Transform(({ value }: { value: string }) => value?.toLowerCase().trim())
  sourceSlug: string;
}
