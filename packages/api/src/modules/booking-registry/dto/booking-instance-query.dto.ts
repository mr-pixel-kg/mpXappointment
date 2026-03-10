import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { SortOrder } from '../../../common/enums/sort-order.enum';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { BookingInstanceStatus } from '../constants/booking-registry.constants';

export enum BookingInstanceSortField {
  REGISTERED_AT = 'registeredAt',
  LAST_HEARTBEAT = 'lastHeartbeat',
  ORGANIZATION_NAME = 'organizationName',
}

export class BookingInstanceQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by instance status',
    enum: BookingInstanceStatus,
  })
  @IsEnum(BookingInstanceStatus)
  @IsOptional()
  status?: BookingInstanceStatus;

  @ApiPropertyOptional({
    description: 'Filter by organization slug',
    example: 'mr-pixel-kg',
  })
  @IsString()
  @MaxLength(100)
  @IsOptional()
  organizationSlug?: string;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: BookingInstanceSortField,
    default: BookingInstanceSortField.REGISTERED_AT,
  })
  @IsEnum(BookingInstanceSortField)
  @IsOptional()
  sortBy?: BookingInstanceSortField = BookingInstanceSortField.REGISTERED_AT;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  sortOrder?: SortOrder = SortOrder.DESC;
}
