import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum OrganizationSortField {
  NAME = 'name',
  CREATED_AT = 'created_at',
}

export class OrganizationQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Sort field',
    enum: OrganizationSortField,
    default: OrganizationSortField.NAME,
  })
  @IsEnum(OrganizationSortField)
  @IsOptional()
  sort?: OrganizationSortField = OrganizationSortField.NAME;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.ASC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  order?: SortOrder = SortOrder.ASC;
}
