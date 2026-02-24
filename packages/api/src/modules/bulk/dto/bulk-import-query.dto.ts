import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

import { BulkResourceType } from '../interfaces/bulk.interfaces';

export class BulkImportQueryDto {
  @ApiPropertyOptional({
    description: 'Resource type (required for CSV uploads)',
    enum: BulkResourceType,
  })
  @IsOptional()
  @IsEnum(BulkResourceType)
  resourceType?: BulkResourceType;

  @ApiPropertyOptional({ description: 'Import invitations from ZIP' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  invitations?: boolean;

  @ApiPropertyOptional({ description: 'Import calendars from ZIP' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  calendars?: boolean;

  @ApiPropertyOptional({ description: 'Import forms from ZIP' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  forms?: boolean;

  @ApiPropertyOptional({ description: 'Import calendar-form attachments from ZIP' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  calendarForms?: boolean;

  @ApiPropertyOptional({ description: 'Import members from ZIP' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  members?: boolean;

  @ApiPropertyOptional({ description: 'Dry-run validation only (no changes persisted)' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  validate?: boolean;

  @ApiPropertyOptional({ description: 'Enable upsert mode (update existing resources)' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  upsert?: boolean;
}
