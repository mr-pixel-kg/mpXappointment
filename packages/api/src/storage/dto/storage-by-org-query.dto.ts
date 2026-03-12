import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { SortOrder } from '../../common/enums/sort-order.enum';

export enum StorageByOrgSortField {
  ORGANIZATION_NAME = 'organizationName',
  TOTAL_SIZE = 'totalSize',
  FILE_COUNT = 'fileCount',
}

export class StorageByOrgQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Sort field',
    enum: StorageByOrgSortField,
    default: StorageByOrgSortField.TOTAL_SIZE,
  })
  @IsEnum(StorageByOrgSortField)
  @IsOptional()
  sortBy?: StorageByOrgSortField = StorageByOrgSortField.TOTAL_SIZE;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  sortOrder?: SortOrder = SortOrder.DESC;
}
