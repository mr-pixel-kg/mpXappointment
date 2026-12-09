import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClsService } from 'nestjs-cls';
import { paginate, Pagination } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { SortOrder } from '../../common/enums/sort-order.enum';
import { AuditStatus } from './constants/audit.constants';
import {
  AuditExportFormat,
  AuditLogsQueryDto,
  AuditLogSortField,
} from './dto/audit-logs-query.dto';
import { AuditEventTypesQueryDto } from './dto/audit-event-types-query.dto';
import { AuditLogDetailResponseDto, AuditLogResponseDto } from './dto/audit-log-response.dto';
import { AuditStatsResponseDto } from './dto/audit-stats-response.dto';
import { AuditLog } from './entities/audit-log.entity';
import type { AuditContext, AuditLogPayload } from './interfaces/audit.interface';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly repository: Repository<AuditLog>,
    private readonly cls: ClsService<AuditContext>,
  ) {}

  log(payload: AuditLogPayload): void {
    void this.logAsync(payload).catch((error: Error) => {
      this.logger.error(`Audit log failed: ${error.message}`, error.stack);
    });
  }

  async logSync(payload: AuditLogPayload): Promise<AuditLog> {
    return this.logAsync(payload);
  }

  private async logAsync(payload: AuditLogPayload): Promise<AuditLog> {
    const context = this.getContext();

    const actorId = payload.actorId ?? context.userId;
    const impersonatorId =
      payload.impersonatorId === undefined ? context.impersonatorId : payload.impersonatorId;
    const auditLog = this.repository.create({
      ...payload,
      correlationId: payload.correlationId ?? context.correlationId,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      actor: actorId ? { id: actorId } : undefined,
      impersonator: impersonatorId ? { id: impersonatorId } : undefined,
      status: payload.status ?? AuditStatus.SUCCESS,
    });

    return this.repository.save(auditLog);
  }

  private getContext(): AuditContext {
    return {
      correlationId: this.cls.get('correlationId') ?? crypto.randomUUID(),
      requestId: this.cls.get('requestId'),
      ipAddress: this.cls.get('ipAddress'),
      userAgent: this.cls.get('userAgent'),
      userId: this.cls.get('userId'),
      impersonatorId: this.cls.get('impersonatorId'),
    };
  }

  async findByCorrelation(correlationId: string): Promise<AuditLog[]> {
    return this.repository.find({
      where: { correlationId },
      relations: ['actor'],
      order: { createdAt: 'ASC' },
    });
  }

  async findByResource(resourceType: string, resourceId: string): Promise<AuditLog[]> {
    return this.repository.find({
      where: { resourceType, resourceId },
      relations: ['actor'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByActor(actorId: string, limit = 100): Promise<AuditLog[]> {
    return this.repository.find({
      where: { actor: { id: actorId } },
      relations: ['actor'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async findAllPaginated(query: AuditLogsQueryDto): Promise<Pagination<AuditLogResponseDto>> {
    const {
      page = 1,
      limit = 20,
      search,
      eventTypes,
      actorType,
      actorId,
      resourceType,
      resourceId,
      status,
      correlationId,
      ipAddress,
      from,
      to,
      sortBy = AuditLogSortField.CREATED_AT,
      sortOrder = SortOrder.DESC,
    } = query;

    const queryBuilder = this.repository
      .createQueryBuilder('audit')
      .leftJoinAndSelect('audit.actor', 'actor')
      .leftJoinAndSelect('audit.impersonator', 'impersonator');

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(actor.email) LIKE :search OR LOWER(actor.username) LIKE :search OR audit.resourceId LIKE :search OR CAST(audit.ipAddress AS text) LIKE :search)',
        { search: searchTerm },
      );
    }

    if (eventTypes) {
      const types = eventTypes.split(',').map((t) => t.trim());
      queryBuilder.andWhere('audit.eventType IN (:...types)', { types });
    }

    if (actorType) {
      queryBuilder.andWhere('audit.actorType = :actorType', { actorType });
    }

    if (actorId) {
      queryBuilder.andWhere('audit.actorId = :actorId', { actorId });
    }

    if (resourceType) {
      queryBuilder.andWhere('audit.resourceType = :resourceType', { resourceType });
    }

    if (resourceId) {
      queryBuilder.andWhere('audit.resourceId = :resourceId', { resourceId });
    }

    if (status) {
      queryBuilder.andWhere('audit.status = :status', { status });
    }

    if (correlationId) {
      queryBuilder.andWhere('audit.correlationId = :correlationId', { correlationId });
    }

    if (ipAddress) {
      queryBuilder.andWhere('audit.ipAddress = :ipAddress', { ipAddress });
    }

    if (from) {
      queryBuilder.andWhere('audit.createdAt >= :from', { from: new Date(from) });
    }

    if (to) {
      queryBuilder.andWhere('audit.createdAt <= :to', { to: new Date(to) });
    }

    const sortOrderValue = sortOrder === SortOrder.ASC ? 'ASC' : 'DESC';
    switch (sortBy) {
      case AuditLogSortField.EVENT_TYPE:
        queryBuilder.orderBy('audit.eventType', sortOrderValue);
        break;
      case AuditLogSortField.CREATED_AT:
      default:
        queryBuilder.orderBy('audit.createdAt', sortOrderValue);
        break;
    }

    const result = await paginate<AuditLog>(queryBuilder, { page, limit });

    const items: AuditLogResponseDto[] = result.items.map((log) => this.mapToResponseDto(log));

    return {
      items,
      meta: result.meta,
      links: result.links,
    };
  }

  async findByIdWithDetails(id: string): Promise<AuditLogDetailResponseDto> {
    const log = await this.repository.findOne({
      where: { id },
      relations: ['actor', 'impersonator'],
    });

    if (!log) {
      throw new NotFoundException('Audit log not found');
    }

    const relatedLogs = await this.repository.find({
      where: { correlationId: log.correlationId },
      relations: ['actor', 'impersonator'],
      order: { createdAt: 'ASC' },
    });

    const relatedEvents = relatedLogs
      .filter((l) => l.id !== log.id)
      .map((l) => this.mapToResponseDto(l));

    return {
      ...this.mapToResponseDto(log),
      changes: log.changes ?? null,
      metadata: log.metadata ?? null,
      requestId: log.requestId ?? null,
      relatedEvents,
    };
  }

  async getStats(from: Date, to: Date): Promise<AuditStatsResponseDto> {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const totalResult = await this.repository
      .createQueryBuilder('audit')
      .select('COUNT(*)', 'total')
      .addSelect(
        `SUM(CASE WHEN audit.status = '${AuditStatus.SUCCESS}' THEN 1 ELSE 0 END)`,
        'success',
      )
      .addSelect(
        `SUM(CASE WHEN audit.status = '${AuditStatus.FAILURE}' THEN 1 ELSE 0 END)`,
        'failure',
      )
      .where('audit.createdAt >= :from', { from })
      .andWhere('audit.createdAt <= :to', { to })
      .getRawOne<{ total: string; success: string; failure: string }>();

    const totalEvents = Number(totalResult?.total) || 0;
    const successCount = Number(totalResult?.success) || 0;
    const failureCount = Number(totalResult?.failure) || 0;
    const successRate =
      totalEvents > 0 ? Math.round((successCount / totalEvents) * 10000) / 100 : 0;

    const todayResult = await this.repository
      .createQueryBuilder('audit')
      .select('COUNT(*)', 'count')
      .where('audit.createdAt >= :todayStart', { todayStart })
      .getRawOne<{ count: string }>();

    const todayCount = Number(todayResult?.count) || 0;

    const eventsOverTime = await this.repository
      .createQueryBuilder('audit')
      .select('DATE(audit.createdAt)', 'date')
      .addSelect(
        `SUM(CASE WHEN audit.status = '${AuditStatus.SUCCESS}' THEN 1 ELSE 0 END)`,
        'success',
      )
      .addSelect(
        `SUM(CASE WHEN audit.status = '${AuditStatus.FAILURE}' THEN 1 ELSE 0 END)`,
        'failure',
      )
      .where('audit.createdAt >= :from', { from })
      .andWhere('audit.createdAt <= :to', { to })
      .groupBy('DATE(audit.createdAt)')
      .orderBy('DATE(audit.createdAt)', 'ASC')
      .getRawMany<{ date: string; success: string; failure: string }>();

    const eventsByType = await this.repository
      .createQueryBuilder('audit')
      .select('audit.eventType', 'eventType')
      .addSelect('COUNT(*)', 'count')
      .where('audit.createdAt >= :from', { from })
      .andWhere('audit.createdAt <= :to', { to })
      .groupBy('audit.eventType')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany<{ eventType: string; count: string }>();

    const eventsByResourceType = await this.repository
      .createQueryBuilder('audit')
      .select('audit.resourceType', 'resourceType')
      .addSelect('COUNT(*)', 'count')
      .where('audit.createdAt >= :from', { from })
      .andWhere('audit.createdAt <= :to', { to })
      .groupBy('audit.resourceType')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany<{ resourceType: string; count: string }>();

    const topActors = await this.repository
      .createQueryBuilder('audit')
      .select('audit.actorId', 'actorId')
      .addSelect('actor.username', 'actorUsername')
      .addSelect('COUNT(*)', 'count')
      .leftJoin('audit.actor', 'actor')
      .where('audit.createdAt >= :from', { from })
      .andWhere('audit.createdAt <= :to', { to })
      .andWhere('audit.actorId IS NOT NULL')
      .groupBy('audit.actorId')
      .addGroupBy('actor.username')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany<{ actorId: string; actorUsername: string; count: string }>();

    const recentLogs = await this.repository.find({
      order: { createdAt: 'DESC' },
      take: 10,
    });

    return {
      totalEvents,
      successCount,
      failureCount,
      successRate,
      todayCount,
      eventsOverTime: eventsOverTime.map((e) => ({
        date: e.date,
        success: Number(e.success) || 0,
        failure: Number(e.failure) || 0,
      })),
      eventsByType: eventsByType.map((e) => ({
        eventType: e.eventType,
        count: Number(e.count) || 0,
      })),
      eventsByResourceType: eventsByResourceType.map((e) => ({
        resourceType: e.resourceType,
        count: Number(e.count) || 0,
      })),
      topActors: topActors.map((a) => ({
        actorId: a.actorId,
        actorUsername: a.actorUsername || 'Unknown',
        count: Number(a.count) || 0,
      })),
      recentActivity: recentLogs.map((l) => ({
        id: l.id,
        eventType: l.eventType,
        resourceType: l.resourceType,
        status: l.status,
        createdAt: l.createdAt,
      })),
    };
  }

  async getDistinctEventTypes(
    query?: AuditEventTypesQueryDto,
  ): Promise<Array<{ value: string; count: number }>> {
    const qb = this.repository
      .createQueryBuilder('audit')
      .select('audit.eventType', 'value')
      .addSelect('COUNT(*)', 'count');

    if (query?.search && query.search.trim()) {
      qb.leftJoin('audit.actor', 'actor');
      const searchTerm = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(actor.email) LIKE :search OR LOWER(actor.username) LIKE :search OR audit.resourceId LIKE :search OR CAST(audit.ipAddress AS text) LIKE :search)',
        { search: searchTerm },
      );
    }

    if (query?.actorType) {
      qb.andWhere('audit.actorType = :actorType', { actorType: query.actorType });
    }

    if (query?.actorId) {
      qb.andWhere('audit.actorId = :actorId', { actorId: query.actorId });
    }

    if (query?.resourceType) {
      qb.andWhere('audit.resourceType = :resourceType', { resourceType: query.resourceType });
    }

    if (query?.resourceId) {
      qb.andWhere('audit.resourceId = :resourceId', { resourceId: query.resourceId });
    }

    if (query?.status) {
      qb.andWhere('audit.status = :status', { status: query.status });
    }

    if (query?.correlationId) {
      qb.andWhere('audit.correlationId = :correlationId', {
        correlationId: query.correlationId,
      });
    }

    if (query?.ipAddress) {
      qb.andWhere('audit.ipAddress = :ipAddress', { ipAddress: query.ipAddress });
    }

    if (query?.from) {
      qb.andWhere('audit.createdAt >= :from', { from: new Date(query.from) });
    }

    if (query?.to) {
      qb.andWhere('audit.createdAt <= :to', { to: new Date(query.to) });
    }

    qb.groupBy('audit.eventType').orderBy('count', 'DESC');

    const result = await qb.getRawMany<{ value: string; count: string }>();

    return result.map((r) => ({
      value: r.value,
      count: Number(r.count) || 0,
    }));
  }

  async exportLogs(
    query: AuditLogsQueryDto,
    format: AuditExportFormat,
  ): Promise<{ data: Buffer; filename: string; contentType: string }> {
    const logs = await this.getLogsForExport(query);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    if (format === AuditExportFormat.JSON) {
      const jsonData = JSON.stringify(logs, null, 2);
      return {
        data: Buffer.from(jsonData),
        filename: `audit-logs-${timestamp}.json`,
        contentType: 'application/json',
      };
    }

    const headers = [
      'id',
      'createdAt',
      'actorId',
      'actorType',
      'eventType',
      'resourceType',
      'resourceId',
      'resourceName',
      'status',
      'correlationId',
      'ipAddress',
      'errorMessage',
      'durationMs',
    ];

    const csvRows = [headers.join(',')];

    for (const log of logs) {
      const logRecord = log as unknown as Record<string, unknown>;
      const row = headers.map((header) => {
        const value = logRecord[header];
        if (value === null || value === undefined) {
          return '';
        }
        if (value instanceof Date) {
          return value.toISOString();
        }
        const stringValue =
          typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
            ? String(value)
            : JSON.stringify(value);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      });
      csvRows.push(row.join(','));
    }

    return {
      data: Buffer.from(csvRows.join('\n')),
      filename: `audit-logs-${timestamp}.csv`,
      contentType: 'text/csv',
    };
  }

  private async getLogsForExport(query: AuditLogsQueryDto): Promise<AuditLog[]> {
    const {
      search,
      eventTypes,
      actorType,
      actorId,
      resourceType,
      resourceId,
      status,
      correlationId,
      ipAddress,
      from,
      to,
    } = query;

    const queryBuilder = this.repository.createQueryBuilder('audit');

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder
        .leftJoin('audit.actor', 'actor')
        .andWhere(
          '(LOWER(actor.email) LIKE :search OR LOWER(actor.username) LIKE :search OR audit.resourceId LIKE :search)',
          { search: searchTerm },
        );
    }

    if (eventTypes) {
      const types = eventTypes.split(',').map((t) => t.trim());
      queryBuilder.andWhere('audit.eventType IN (:...types)', { types });
    }

    if (actorType) {
      queryBuilder.andWhere('audit.actorType = :actorType', { actorType });
    }

    if (actorId) {
      queryBuilder.andWhere('audit.actorId = :actorId', { actorId });
    }

    if (resourceType) {
      queryBuilder.andWhere('audit.resourceType = :resourceType', { resourceType });
    }

    if (resourceId) {
      queryBuilder.andWhere('audit.resourceId = :resourceId', { resourceId });
    }

    if (status) {
      queryBuilder.andWhere('audit.status = :status', { status });
    }

    if (correlationId) {
      queryBuilder.andWhere('audit.correlationId = :correlationId', { correlationId });
    }

    if (ipAddress) {
      queryBuilder.andWhere('audit.ipAddress = :ipAddress', { ipAddress });
    }

    if (from) {
      queryBuilder.andWhere('audit.createdAt >= :from', { from: new Date(from) });
    }

    if (to) {
      queryBuilder.andWhere('audit.createdAt <= :to', { to: new Date(to) });
    }

    queryBuilder.orderBy('audit.createdAt', 'DESC');
    queryBuilder.take(10000);

    return queryBuilder.getMany();
  }

  private mapToResponseDto(log: AuditLog): AuditLogResponseDto {
    return {
      id: log.id,
      createdAt: log.createdAt,
      actorId: log.actor?.id ?? null,
      actor: log.actor
        ? {
            id: log.actor.id,
            username: log.actor.username,
            email: log.actor.email,
          }
        : null,
      impersonator: log.impersonator
        ? {
            id: log.impersonator.id,
            username: log.impersonator.username,
            email: log.impersonator.email,
          }
        : null,
      actorType: log.actorType,
      eventType: log.eventType,
      resourceType: log.resourceType,
      resourceId: log.resourceId,
      resourceName: log.resourceName ?? null,
      status: log.status,
      correlationId: log.correlationId,
      ipAddress: log.ipAddress ?? null,
      userAgent: log.userAgent ?? null,
      errorMessage: log.errorMessage ?? null,
      durationMs: log.durationMs ?? null,
    };
  }
}
