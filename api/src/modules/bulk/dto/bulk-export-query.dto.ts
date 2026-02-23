import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class BulkExportQueryDto {
  @ApiPropertyOptional({ description: 'Include invitations in export' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  invitations?: boolean;

  @ApiPropertyOptional({ description: 'Include calendars in export' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  calendars?: boolean;

  @ApiPropertyOptional({ description: 'Include forms in export' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  forms?: boolean;

  @ApiPropertyOptional({ description: 'Include calendar-form attachments in export' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  calendarForms?: boolean;

  @ApiPropertyOptional({ description: 'Include members in export' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  members?: boolean;

  @ApiPropertyOptional({ description: 'Include media files in a ZIP archive' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  includeMedia?: boolean;
}
