import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum CalendarMemberSortField {
  ROLE = 'role',
  NAME = 'name',
  CREATED_AT = 'created_at',
}

export class CalendarMemberQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Sort field',
    enum: CalendarMemberSortField,
    default: CalendarMemberSortField.ROLE,
  })
  @IsEnum(CalendarMemberSortField)
  @IsOptional()
  sort?: CalendarMemberSortField = CalendarMemberSortField.ROLE;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.ASC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  order?: SortOrder = SortOrder.ASC;
}
