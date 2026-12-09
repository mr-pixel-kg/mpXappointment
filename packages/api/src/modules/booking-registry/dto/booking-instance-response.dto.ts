import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';

import {
  BookingInstanceStatus,
  type BookingInstanceHealthCheck,
} from '../constants/booking-registry.constants';

@Exclude()
class BookingInstanceOrganizationDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Mr. Pixel KG' })
  @Expose()
  name: string;

  @ApiProperty({ example: 'mr-pixel-kg' })
  @Expose()
  slug: string;
}

@Exclude()
export class BookingInstanceResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: '660e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  instanceId: string;

  @ApiPropertyOptional({ example: '770e8400-e29b-41d4-a716-446655440000', nullable: true })
  @Expose()
  deploymentId: string | null;

  @ApiPropertyOptional({ type: () => BookingInstanceOrganizationDto, nullable: true })
  @Expose()
  @Type(() => BookingInstanceOrganizationDto)
  organization: BookingInstanceOrganizationDto | null;

  @ApiProperty({ example: '0.3.21' })
  @Expose()
  instanceVersion: string;

  @ApiProperty({ example: '0.3.21' })
  @Expose()
  bookingModuleVersion: string;

  @ApiProperty({ example: 'https://booking-mrpixel.mpxappointment.app' })
  @Expose()
  baseUrl: string;

  @ApiProperty({ enum: BookingInstanceStatus, example: BookingInstanceStatus.HEALTHY })
  @Expose()
  status: BookingInstanceStatus;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @Expose()
  lastHeartbeat: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @Expose()
  registeredAt: Date;

  @ApiPropertyOptional({ nullable: true })
  @Expose()
  metadata?: Record<string, unknown>;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Health check results from the last heartbeat',
    example: {
      api: { status: 'ok' },
      render: { status: 'error', message: 'Page render returned HTTP 500' },
    },
  })
  @Expose()
  healthChecks: Record<string, BookingInstanceHealthCheck> | null;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @Expose()
  updatedAt: Date;
}
