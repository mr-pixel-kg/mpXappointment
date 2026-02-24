import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum InvitationSortField {
  EMAIL = 'email',
  CREATED_AT = 'created_at',
  EXPIRES_AT = 'expires_at',
}

export class InvitationQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Sort field',
    enum: InvitationSortField,
    default: InvitationSortField.CREATED_AT,
  })
  @IsEnum(InvitationSortField)
  @IsOptional()
  sort?: InvitationSortField = InvitationSortField.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  order?: SortOrder = SortOrder.DESC;
}
