import { ApiProperty } from '@nestjs/swagger';

import { Maintenance } from '../interfaces/status.interface';

export class MaintenanceResponseDto implements Maintenance {
  @ApiProperty({ example: '1', description: 'Unique maintenance identifier' })
  id: string;

  @ApiProperty({ example: 'Scheduled Database Maintenance', description: 'Maintenance title' })
  title: string;

  @ApiProperty({
    example: 'Routine database optimization and updates',
    description: 'Maintenance description',
  })
  description: string;

  @ApiProperty({
    example: 'scheduled',
    description: 'Current maintenance status',
  })
  status: string;

  @ApiProperty({
    example: '2024-01-20T02:00:00.000Z',
    description: 'Scheduled start time',
    nullable: true,
  })
  startDate: Date | null;

  @ApiProperty({
    example: '2024-01-20T04:00:00.000Z',
    description: 'Scheduled end time',
    nullable: true,
  })
  endDate: Date | null;
}
