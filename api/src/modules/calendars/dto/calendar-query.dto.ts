import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SortOrder } from '../../../common/enums/sort-order.enum';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';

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
}
