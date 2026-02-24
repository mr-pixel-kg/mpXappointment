import { ApiProperty } from '@nestjs/swagger';

import { MonitorCounts, OverallStatus, StatusSummary } from '../interfaces/status.interface';

class MonitorCountsDto implements MonitorCounts {
  @ApiProperty({ example: 10, description: 'Total number of monitors' })
  total: number;

  @ApiProperty({ example: 8, description: 'Number of monitors that are up' })
  up: number;

  @ApiProperty({ example: 1, description: 'Number of monitors that are down' })
  down: number;

  @ApiProperty({ example: 0, description: 'Number of monitors in pending state' })
  pending: number;

  @ApiProperty({ example: 1, description: 'Number of monitors in maintenance' })
  maintenance: number;
}

export class StatusSummaryResponseDto implements StatusSummary {
  @ApiProperty({
    enum: OverallStatus,
    example: OverallStatus.OPERATIONAL,
    description: 'Overall system status',
  })
  status: OverallStatus;

  @ApiProperty({
    example: 'All Systems Operational',
    description: 'Human-readable status text',
  })
  statusText: string;

  @ApiProperty({
    example: '2024-01-15T10:30:00.000Z',
    description: 'When the status was last updated',
  })
  lastUpdated: Date;

  @ApiProperty({ type: MonitorCountsDto, description: 'Monitor count breakdown' })
  monitors: MonitorCountsDto;

  @ApiProperty({ example: 0, description: 'Number of active incidents' })
  activeIncidents: number;

  @ApiProperty({ example: 1, description: 'Number of scheduled maintenances' })
  scheduledMaintenances: number;
}
