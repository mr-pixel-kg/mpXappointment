import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum SessionSortField {
  CREATED_AT = 'created_at',
  EXPIRES_AT = 'expires_at',
}

export class SessionQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Sort field',
    enum: SessionSortField,
    default: SessionSortField.CREATED_AT,
  })
  @IsEnum(SessionSortField)
  @IsOptional()
  sort?: SessionSortField = SessionSortField.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  order?: SortOrder = SortOrder.DESC;
}
