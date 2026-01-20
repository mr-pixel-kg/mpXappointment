import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum AdminOrganizationSortField {
  NAME = 'name',
  CREATED_AT = 'createdAt',
  MEMBER_COUNT = 'memberCount',
}

export class AdminOrganizationQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by organizations with quota (paid)',
    example: true,
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @IsOptional()
  hasQuota?: boolean;

  @ApiPropertyOptional({
    description: 'Filter by active quota status',
    example: true,
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @IsOptional()
  quotaActive?: boolean;

  @ApiPropertyOptional({
    description: 'Filter organizations created after this date',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  createdFrom?: string;

  @ApiPropertyOptional({
    description: 'Filter organizations created before this date',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsDateString()
  @IsOptional()
  createdTo?: string;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: AdminOrganizationSortField,
    default: AdminOrganizationSortField.CREATED_AT,
  })
  @IsEnum(AdminOrganizationSortField)
  @IsOptional()
  sortBy?: AdminOrganizationSortField = AdminOrganizationSortField.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  sortOrder?: SortOrder = SortOrder.DESC;
}
