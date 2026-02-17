import { ApiProperty } from '@nestjs/swagger';

import { StatusOverview } from '../interfaces/status.interface';
import { IncidentResponseDto } from './incident-response.dto';
import { MaintenanceResponseDto } from './maintenance-response.dto';
import { MonitorResponseDto } from './monitor-response.dto';
import { StatusSummaryResponseDto } from './status-summary-response.dto';

export class StatusOverviewResponseDto extends StatusSummaryResponseDto implements StatusOverview {
  @ApiProperty({
    type: [MonitorResponseDto],
    description: 'List of all monitored resources',
  })
  monitorsList: MonitorResponseDto[];

  @ApiProperty({
    type: [IncidentResponseDto],
    description: 'List of active incidents',
  })
  incidents: IncidentResponseDto[];

  @ApiProperty({
    type: [MaintenanceResponseDto],
    description: 'List of scheduled maintenances',
  })
  maintenances: MaintenanceResponseDto[];
}
