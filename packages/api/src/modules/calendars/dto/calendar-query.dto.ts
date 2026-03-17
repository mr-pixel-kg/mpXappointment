import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import { SortOrder } from '../../../common/enums/sort-order.enum';
import { IsArray, IsUUID } from 'class-validator';

export enum CalendarSortField {
  NAME = 'name',
  CREATED_AT = 'created_at',
  UPDATED_AT = 'updated_at',
}

export class CalendarQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Sort field',
    enum: CalendarSortField,
    default: CalendarSortField.NAME,
  })
  @IsEnum(CalendarSortField)
  @IsOptional()
  sort?: CalendarSortField = CalendarSortField.NAME;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.ASC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  order?: SortOrder = SortOrder.ASC;

  @ApiPropertyOptional({
    description: 'Filter by visibility',
    enum: CalendarVisibility,
  })
  @IsEnum(CalendarVisibility)
  @IsOptional()
  visibility?: CalendarVisibility;

  @ApiPropertyOptional({
    description: 'Filter by active status',
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Filter by user role in calendar',
    enum: CalendarRole,
  })
  @IsEnum(CalendarRole)
  @IsOptional()
  role?: CalendarRole;

  @ApiPropertyOptional({ description: 'Filter by tag IDs (comma-separated)' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.split(',') : value,
  )
  @IsArray()
  @IsUUID('4', { each: true })
  tagIds?: string[];
}
