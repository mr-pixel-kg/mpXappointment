import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { FormVisibility } from '../../../common/enums/form-visibility.enum';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum AdminFormSortField {
  NAME = 'name',
  CREATED_AT = 'createdAt',
}

export class AdminFormQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by organization ID',
    format: 'uuid',
  })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({
    description: 'Filter by visibility',
    enum: FormVisibility,
  })
  @IsEnum(FormVisibility)
  @IsOptional()
  visibility?: FormVisibility;

  @ApiPropertyOptional({
    description: 'Filter by active status',
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Filter forms created after this date',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  createdFrom?: string;

  @ApiPropertyOptional({
    description: 'Filter forms created before this date',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsDateString()
  @IsOptional()
  createdTo?: string;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: AdminFormSortField,
    default: AdminFormSortField.CREATED_AT,
  })
  @IsEnum(AdminFormSortField)
  @IsOptional()
  sortBy?: AdminFormSortField = AdminFormSortField.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  sortOrder?: SortOrder = SortOrder.DESC;
}
