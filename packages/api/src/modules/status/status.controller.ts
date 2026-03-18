import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '../auth/decorators/public.decorator';
import { HeartbeatResponseDto } from './dto/heartbeat-response.dto';
import { IncidentResponseDto } from './dto/incident-response.dto';
import { MaintenanceResponseDto } from './dto/maintenance-response.dto';
import { MonitorResponseDto } from './dto/monitor-response.dto';
import { StatusOverviewResponseDto } from './dto/status-overview-response.dto';
import { StatusService } from './status.service';

@ApiTags('Status')
@Controller('status')
@Public()
export class StatusController {
  constructor(private readonly statusService: StatusService) {}

  private ensureEnabled(): void {
    if (!this.statusService.isEnabled()) {
      throw new ServiceUnavailableException('Status provider is not configured');
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get Status Overview' })
  @ApiResponse({
    status: 200,
    description: 'Unified status overview with monitors, incidents, and maintenances',
  })
  @ApiResponse({ status: 503, description: 'Failed to fetch status overview' })
  async getStatusOverview(): Promise<StatusOverviewResponseDto | { enabled: false }> {
    if (!this.statusService.isEnabled()) {
      return { enabled: false };
    }
    const overview = await this.statusService.getStatusOverview();
    if (!overview) {
      throw new ServiceUnavailableException('Failed to fetch status overview');
    }
    return overview;
  }

  @Get('monitors')
  @ApiOperation({ summary: 'List All Monitors' })
  @ApiResponse({
    status: 200,
    description: 'List of all monitored resources',
    type: [MonitorResponseDto],
  })
  @ApiResponse({ status: 503, description: 'Status provider not configured' })
  async getMonitors(): Promise<MonitorResponseDto[]> {
    this.ensureEnabled();
    return this.statusService.getMonitors();
  }

  @Get('monitors/:id')
  @ApiOperation({ summary: 'Get Monitor Details' })
  @ApiParam({ name: 'id', description: 'Monitor ID' })
  @ApiResponse({
    status: 200,
    description: 'Monitor details',
    type: MonitorResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Monitor not found' })
  @ApiResponse({ status: 503, description: 'Status provider not configured' })
  async getMonitor(@Param('id') id: string): Promise<MonitorResponseDto> {
    this.ensureEnabled();
    const monitor = await this.statusService.getMonitor(id);
    if (!monitor) {
      throw new NotFoundException(`Monitor with ID '${id}' not found`);
    }
    return monitor;
  }

  @Get('incidents')
  @ApiOperation({ summary: 'List Active Incidents' })
  @ApiResponse({
    status: 200,
    description: 'List of active incidents',
    type: [IncidentResponseDto],
  })
  @ApiResponse({ status: 503, description: 'Status provider not configured' })
  async getIncidents(): Promise<IncidentResponseDto[]> {
    this.ensureEnabled();
    return this.statusService.getIncidents();
  }

  @Get('maintenances')
  @ApiOperation({ summary: 'List Scheduled Maintenances' })
  @ApiResponse({
    status: 200,
    description: 'List of scheduled maintenances',
    type: [MaintenanceResponseDto],
  })
  @ApiResponse({ status: 503, description: 'Status provider not configured' })
  async getMaintenances(): Promise<MaintenanceResponseDto[]> {
    this.ensureEnabled();
    return this.statusService.getMaintenances();
  }

  @Get('heartbeat')
  @ApiOperation({ summary: 'Get Recent Heartbeat Data' })
  @ApiQuery({
    name: 'monitorId',
    required: false,
    description: 'Filter by specific monitor ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Recent heartbeat/ping data',
    type: [HeartbeatResponseDto],
  })
  @ApiResponse({ status: 503, description: 'Status provider not configured' })
  async getHeartbeats(@Query('monitorId') monitorId?: string): Promise<HeartbeatResponseDto[]> {
    this.ensureEnabled();
    return this.statusService.getHeartbeats(monitorId);
  }
}
