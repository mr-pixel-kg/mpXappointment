import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { ActorType, AuditStatus } from '../constants/audit.constants';

export class AuditLogActorDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'johndoe' })
  username: string;

  @ApiProperty({ example: 'john@example.com' })
  email: string;
}

export class AuditLogResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt: Date;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440000', nullable: true })
  actorId?: string | null;

  @ApiPropertyOptional({ type: () => AuditLogActorDto, nullable: true })
  @Type(() => AuditLogActorDto)
  actor?: AuditLogActorDto | null;

  @ApiPropertyOptional({ type: () => AuditLogActorDto, nullable: true })
  @Type(() => AuditLogActorDto)
  impersonator?: AuditLogActorDto | null;

  @ApiProperty({ enum: ActorType, example: ActorType.USER })
  actorType: ActorType;

  @ApiProperty({ example: 'user.login' })
  eventType: string;

  @ApiProperty({ example: 'user' })
  resourceType: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  resourceId: string;

  @ApiPropertyOptional({ example: 'john@example.com', nullable: true })
  resourceName?: string | null;

  @ApiProperty({ enum: AuditStatus, example: AuditStatus.SUCCESS })
  status: AuditStatus;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  correlationId: string;

  @ApiPropertyOptional({ example: '192.168.1.1', nullable: true })
  ipAddress?: string | null;

  @ApiPropertyOptional({ example: 'Mozilla/5.0 ...', nullable: true })
  userAgent?: string | null;

  @ApiPropertyOptional({ example: 'Invalid credentials', nullable: true })
  errorMessage?: string | null;

  @ApiPropertyOptional({ example: 150, nullable: true })
  durationMs?: number | null;
}

export class PaginatedAuditLogResponseDto {
  @ApiProperty({
    type: [AuditLogResponseDto],
    description: 'List of audit logs',
  })
  @Type(() => AuditLogResponseDto)
  items: AuditLogResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}

export class AuditLogChangeDto {
  @ApiProperty({ example: 'john@oldexample.com' })
  old: unknown;

  @ApiProperty({ example: 'john@newexample.com' })
  new: unknown;
}

export class AuditLogDetailResponseDto extends AuditLogResponseDto {
  @ApiPropertyOptional({
    nullable: true,
    description: 'Changes made in this event',
    example: { email: { old: 'old@example.com', new: 'new@example.com' } },
  })
  changes?: Record<string, { old: unknown; new: unknown }> | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Additional metadata about the event',
    example: { browser: 'Chrome', os: 'Windows' },
  })
  metadata?: Record<string, unknown> | null;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440000', nullable: true })
  requestId?: string | null;

  @ApiProperty({
    type: [AuditLogResponseDto],
    description: 'Related events with the same correlation ID',
  })
  @Type(() => AuditLogResponseDto)
  relatedEvents: AuditLogResponseDto[];
}
