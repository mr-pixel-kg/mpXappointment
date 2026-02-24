import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum AdminCalendarSortField {
  NAME = 'name',
  CREATED_AT = 'createdAt',
}

export class AdminCalendarQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by organization ID',
    format: 'uuid',
  })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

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
    description: 'Filter calendars created after this date',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  createdFrom?: string;

  @ApiPropertyOptional({
    description: 'Filter calendars created before this date',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsDateString()
  @IsOptional()
  createdTo?: string;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: AdminCalendarSortField,
    default: AdminCalendarSortField.CREATED_AT,
  })
  @IsEnum(AdminCalendarSortField)
  @IsOptional()
  sortBy?: AdminCalendarSortField = AdminCalendarSortField.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  sortOrder?: SortOrder = SortOrder.DESC;
}
