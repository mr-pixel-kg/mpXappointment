import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Monitor, MonitorStatus } from '../interfaces/status.interface';

export class MonitorResponseDto implements Monitor {
  @ApiProperty({ example: '1', description: 'Unique monitor identifier' })
  id: string;

  @ApiProperty({ example: 'API Server', description: 'Monitor name' })
  name: string;

  @ApiProperty({ example: 'http', description: 'Monitor type (http, ping, tcp, etc.)' })
  type: string;

  @ApiProperty({
    enum: MonitorStatus,
    example: MonitorStatus.UP,
    description: 'Current monitor status',
  })
  status: MonitorStatus;

  @ApiProperty({ example: 99.95, description: 'Uptime percentage (0-100)' })
  uptimePercentage: number;

  @ApiPropertyOptional({
    example: '2024-01-15T10:30:00.000Z',
    description: 'Last check timestamp',
    nullable: true,
  })
  lastCheck: Date | null;

  @ApiPropertyOptional({
    example: 45,
    description: 'Response time in milliseconds',
    nullable: true,
  })
  responseTime: number | null;

  @ApiProperty({
    type: [String],
    example: ['production', 'api'],
    description: 'Monitor tags',
  })
  tags: string[];
}
