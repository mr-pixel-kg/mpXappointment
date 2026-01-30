import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Heartbeat, MonitorStatus } from '../interfaces/status.interface';

export class HeartbeatResponseDto implements Heartbeat {
  @ApiProperty({ example: '1', description: 'Monitor ID this heartbeat belongs to' })
  monitorId: string;

  @ApiProperty({
    example: '2024-01-15T10:30:00.000Z',
    description: 'Heartbeat timestamp',
  })
  timestamp: Date;

  @ApiProperty({
    enum: MonitorStatus,
    example: MonitorStatus.UP,
    description: 'Status at this heartbeat',
  })
  status: MonitorStatus;

  @ApiPropertyOptional({
    example: 45,
    description: 'Response time in milliseconds',
    nullable: true,
  })
  responseTime: number | null;

  @ApiPropertyOptional({
    example: 'OK',
    description: 'Status message',
    nullable: true,
  })
  message: string | null;
}
