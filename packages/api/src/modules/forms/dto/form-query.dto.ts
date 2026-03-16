import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { FormRole } from '../../../common/enums/form-role.enum';
import { FormVisibility } from '../../../common/enums/form-visibility.enum';
import { SortOrder } from '../../../common/enums/sort-order.enum';

export enum FormSortField {
  NAME = 'name',
  CREATED_AT = 'created_at',
  UPDATED_AT = 'updated_at',
}

export class FormQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Sort field',
    enum: FormSortField,
    default: FormSortField.NAME,
  })
  @IsEnum(FormSortField)
  @IsOptional()
  sort?: FormSortField = FormSortField.NAME;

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
    description: 'Filter by user role in form',
    enum: FormRole,
  })
  @IsEnum(FormRole)
  @IsOptional()
  role?: FormRole;

  @ApiPropertyOptional({ description: 'Filter by tag IDs (comma-separated)' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.split(',') : value,
  )
  @IsArray()
  @IsUUID('4', { each: true })
  tagIds?: string[];
}
