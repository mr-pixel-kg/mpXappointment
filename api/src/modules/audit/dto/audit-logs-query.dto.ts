import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SortOrder } from '../../../common/enums/sort-order.enum';
import { ActorType, AuditStatus } from '../constants/audit.constants';

export enum AuditLogSortField {
  CREATED_AT = 'createdAt',
  EVENT_TYPE = 'eventType',
}

export class AuditLogsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Comma-separated list of event types to filter',
    example: 'user.login,user.logout',
  })
  @IsString()
  @IsOptional()
  eventTypes?: string;

  @ApiPropertyOptional({
    description: 'Filter by actor type',
    enum: ActorType,
  })
  @IsEnum(ActorType)
  @IsOptional()
  actorType?: ActorType;

  @ApiPropertyOptional({
    description: 'Filter by actor ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  @IsOptional()
  actorId?: string;

  @ApiPropertyOptional({
    description: 'Filter by resource type',
    example: 'user',
  })
  @IsString()
  @IsOptional()
  resourceType?: string;

  @ApiPropertyOptional({
    description: 'Filter by resource ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsString()
  @IsOptional()
  resourceId?: string;

  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: AuditStatus,
  })
  @IsEnum(AuditStatus)
  @IsOptional()
  status?: AuditStatus;

  @ApiPropertyOptional({
    description: 'Filter by correlation ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  @IsOptional()
  correlationId?: string;

  @ApiPropertyOptional({
    description: 'Filter by IP address',
    example: '192.168.1.1',
  })
  @IsString()
  @IsOptional()
  ipAddress?: string;

  @ApiPropertyOptional({
    description: 'Filter logs created after this date',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  from?: string;

  @ApiPropertyOptional({
    description: 'Filter logs created before this date',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsDateString()
  @IsOptional()
  to?: string;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: AuditLogSortField,
    default: AuditLogSortField.CREATED_AT,
  })
  @IsEnum(AuditLogSortField)
  @IsOptional()
  sortBy?: AuditLogSortField = AuditLogSortField.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
  })
  @IsEnum(SortOrder)
  @IsOptional()
  sortOrder?: SortOrder = SortOrder.DESC;
}

export enum AuditExportFormat {
  CSV = 'csv',
  JSON = 'json',
}

export class AuditExportQueryDto extends AuditLogsQueryDto {
  @ApiPropertyOptional({
    description: 'Export format',
    enum: AuditExportFormat,
    default: AuditExportFormat.CSV,
  })
  @IsEnum(AuditExportFormat)
  @IsOptional()
  format?: AuditExportFormat = AuditExportFormat.CSV;
}
