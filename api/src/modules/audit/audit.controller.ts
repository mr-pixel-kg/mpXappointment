import { Controller, Get, Param, ParseUUIDPipe, Query, Res, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { AuditService } from './audit.service';
import { AuditEventTypesQueryDto } from './dto/audit-event-types-query.dto';
import { AuditEventTypesResponseDto } from './dto/audit-event-types-response.dto';
import {
  AuditLogDetailResponseDto,
  PaginatedAuditLogResponseDto,
} from './dto/audit-log-response.dto';
import {
  AuditExportFormat,
  AuditExportQueryDto,
  AuditLogsQueryDto,
} from './dto/audit-logs-query.dto';
import { AuditStatsQueryDto } from './dto/audit-stats-query.dto';
import { AuditStatsResponseDto } from './dto/audit-stats-response.dto';

@ApiTags('Audit')
@ApiBearerAuth('access_token')
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('stats')
  @RequirePermissions(['global:audit.read'])
  @ApiOperation({ summary: 'Get Audit Statistics' })
  @ApiResponse({
    status: 200,
    description: 'Audit statistics for the specified date range',
    type: AuditStatsResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async getStats(@Query() query: AuditStatsQueryDto): Promise<AuditStatsResponseDto> {
    const now = new Date();
    const defaultFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const from = query.from ? new Date(query.from) : defaultFrom;
    const to = query.to ? new Date(query.to) : now;

    return this.auditService.getStats(from, to);
  }

  @Get('logs')
  @RequirePermissions(['global:audit.read'])
  @ApiOperation({ summary: 'List Audit Logs' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of audit logs',
    type: PaginatedAuditLogResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async findAll(@Query() query: AuditLogsQueryDto): Promise<PaginatedAuditLogResponseDto> {
    return this.auditService.findAllPaginated(query);
  }

  @Get('logs/export')
  @RequirePermissions(['global:audit.export'])
  @ApiOperation({ summary: 'Export Audit Logs' })
  @ApiResponse({
    status: 200,
    description: 'Audit logs file download (CSV or JSON)',
    content: {
      'text/csv': {
        schema: { type: 'string', format: 'binary' },
      },
      'application/json': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async exportLogs(
    @Query() query: AuditExportQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const format = query.format ?? AuditExportFormat.CSV;
    const result = await this.auditService.exportLogs(query, format);

    res.set({
      'Content-Type': result.contentType,
      'Content-Disposition': `attachment; filename="${result.filename}"`,
    });

    return new StreamableFile(result.data);
  }

  @Get('logs/:auditLogId')
  @RequirePermissions(['global:audit.read'])
  @ApiOperation({ summary: 'Get Audit Log Detail' })
  @ApiParam({ name: 'auditLogId', description: 'Audit Log ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Audit log details with related events',
    type: AuditLogDetailResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Audit log not found' })
  async findOne(
    @Param('auditLogId', ParseUUIDPipe) auditLogId: string,
  ): Promise<AuditLogDetailResponseDto> {
    return this.auditService.findByIdWithDetails(auditLogId);
  }

  @Get('event-types')
  @RequirePermissions(['global:audit.read'])
  @ApiOperation({ summary: 'Get Audit Event Types' })
  @ApiResponse({
    status: 200,
    description: 'List of distinct event types with counts',
    type: AuditEventTypesResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async getEventTypes(
    @Query() query: AuditEventTypesQueryDto,
  ): Promise<AuditEventTypesResponseDto> {
    const eventTypes = await this.auditService.getDistinctEventTypes(query);
    return { eventTypes };
  }
}
