import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

import { ActorType, AuditStatus } from '../constants/audit.constants';

export class AuditEventTypesQueryDto {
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
    description: 'Filter event types from logs created after this date',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsDateString()
  @IsOptional()
  from?: string;

  @ApiPropertyOptional({
    description: 'Filter event types from logs created before this date',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsDateString()
  @IsOptional()
  to?: string;

  @ApiPropertyOptional({
    description: 'Free-text search (actor email/username, resource ID, IP address)',
  })
  @IsString()
  @IsOptional()
  search?: string;
}
