import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum MembershipSortField {
  ROLE = 'role',
  NAME = 'name',
  CREATED_AT = 'created_at',
}

export class MembershipQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Sort field',
    enum: MembershipSortField,
    default: MembershipSortField.ROLE,
  })
  @IsEnum(MembershipSortField)
  @IsOptional()
  sort?: MembershipSortField = MembershipSortField.ROLE;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.ASC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  order?: SortOrder = SortOrder.ASC;
}
