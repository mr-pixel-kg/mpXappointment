import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsObject, IsOptional, IsUUID } from 'class-validator';

import {
  BookingInstanceHealth,
  type BookingInstanceHealthCheck,
} from '../constants/booking-registry.constants';

export class BookingInstanceHeartbeatDto {
  @ApiProperty({
    description: 'Unique instance identifier',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  instanceId: string;

  @ApiPropertyOptional({
    enum: BookingInstanceHealth,
    description: 'Result of the instance health checks; omitted by older instances',
    example: BookingInstanceHealth.OK,
  })
  @IsEnum(BookingInstanceHealth)
  @IsOptional()
  status?: BookingInstanceHealth;

  @ApiPropertyOptional({
    description: 'Individual health check results keyed by check name',
    example: {
      api: { status: 'ok' },
      render: { status: 'error', message: 'Page render returned HTTP 500' },
    },
  })
  @IsObject()
  @IsOptional()
  checks?: Record<string, BookingInstanceHealthCheck>;
}
