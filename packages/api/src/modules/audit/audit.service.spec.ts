import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClsService } from 'nestjs-cls';

jest.mock('nestjs-typeorm-paginate', () => ({
  paginate: jest.fn().mockResolvedValue({
    items: [],
    meta: {
      itemCount: 0,
      totalItems: 0,
      itemsPerPage: 20,
      totalPages: 0,
      currentPage: 1,
    },
    links: {},
  }),
}));

import { paginate } from 'nestjs-typeorm-paginate';

import { createMockClsService } from '../../test/mocks';
import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
  type MockQueryBuilder,
} from '../../test/mocks';
import { createMockAuditLog, resetAuditLogFactory } from '../../test/factories';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { AuditService } from './audit.service';
import { ActorType, AuditStatus } from './constants/audit.constants';
import { AuditExportFormat, AuditLogSortField } from './dto/audit-logs-query.dto';
import { AuditLog } from './entities/audit-log.entity';

const mockPaginate = paginate as jest.Mock;

describe('AuditService', () => {
  let service: AuditService;
  let auditRepository: MockRepository<AuditLog>;
  let mockClsService: ReturnType<typeof createMockClsService>;

  beforeEach(async () => {
    resetAuditLogFactory();

    auditRepository = createMockRepository<AuditLog>();
    mockClsService = createMockClsService({
      correlationId: 'test-correlation-id',
      requestId: 'test-request-id',
      ipAddress: '192.168.1.1',
      userAgent: 'Test Agent',
      userId: 'user-1',
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: getRepositoryToken(AuditLog), useValue: auditRepository },
        { provide: ClsService, useValue: mockClsService },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('log', () => {
    const mockPayload = {
      actorType: ActorType.USER,
      eventType: 'user.login',
      resourceType: 'session',
      resourceId: 'session-1',
    };

    it('should create audit log asynchronously (fire and forget)', () => {
      const mockAuditLog = { id: 'audit-1', ...mockPayload };
      auditRepository.create!.mockReturnValue(mockAuditLog);
      auditRepository.save!.mockResolvedValue(mockAuditLog);

      service.log(mockPayload);

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'user.login',
          resourceType: 'session',
        }),
      );
    });

    it('should merge context from ClsService', async () => {
      const mockAuditLog = { id: 'audit-1', ...mockPayload };
      auditRepository.create!.mockReturnValue(mockAuditLog);
      auditRepository.save!.mockResolvedValue(mockAuditLog);

      await service.logSync(mockPayload);

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          correlationId: 'test-correlation-id',
          requestId: 'test-request-id',
          ipAddress: '192.168.1.1',
          userAgent: 'Test Agent',
        }),
      );
    });

    it('should use provided actorId over context userId', async () => {
      const payloadWithActor = { ...mockPayload, actorId: 'explicit-actor' };
      const mockAuditLog = { id: 'audit-1', ...payloadWithActor };
      auditRepository.create!.mockReturnValue(mockAuditLog);
      auditRepository.save!.mockResolvedValue(mockAuditLog);

      await service.logSync(payloadWithActor);

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'explicit-actor',
        }),
      );
    });

    it('should fallback to context userId when actorId not provided', async () => {
      const mockAuditLog = { id: 'audit-1', ...mockPayload };
      auditRepository.create!.mockReturnValue(mockAuditLog);
      auditRepository.save!.mockResolvedValue(mockAuditLog);

      await service.logSync(mockPayload);

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          actor: { id: 'user-1' },
        }),
      );
    });

    it('should take impersonator from context', async () => {
      mockClsService.set('impersonatorId', 'admin-1');
      auditRepository.create!.mockReturnValue({ id: 'audit-1' });
      auditRepository.save!.mockResolvedValue({ id: 'audit-1' });

      await service.logSync(mockPayload);

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          actor: { id: 'user-1' },
          impersonator: { id: 'admin-1' },
        }),
      );
    });

    it('should let an explicit null impersonatorId override context', async () => {
      mockClsService.set('impersonatorId', 'admin-1');
      auditRepository.create!.mockReturnValue({ id: 'audit-1' });
      auditRepository.save!.mockResolvedValue({ id: 'audit-1' });

      await service.logSync({ ...mockPayload, impersonatorId: null });

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ impersonator: undefined }),
      );
    });

    it('should default status to SUCCESS', async () => {
      const mockAuditLog = { id: 'audit-1', ...mockPayload };
      auditRepository.create!.mockReturnValue(mockAuditLog);
      auditRepository.save!.mockResolvedValue(mockAuditLog);

      await service.logSync(mockPayload);

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should use provided status over default', async () => {
      const payloadWithStatus = { ...mockPayload, status: AuditStatus.FAILURE };
      const mockAuditLog = { id: 'audit-1', ...payloadWithStatus };
      auditRepository.create!.mockReturnValue(mockAuditLog);
      auditRepository.save!.mockResolvedValue(mockAuditLog);

      await service.logSync(payloadWithStatus);

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AuditStatus.FAILURE,
        }),
      );
    });

    it('should not throw when save fails (fire and forget)', () => {
      auditRepository.create!.mockReturnValue({ id: 'audit-1' });
      auditRepository.save!.mockRejectedValue(new Error('DB error'));

      expect(() => service.log(mockPayload)).not.toThrow();
    });
  });

  describe('logSync', () => {
    it('should return saved audit log', async () => {
      const mockPayload = {
        actorType: ActorType.USER,
        eventType: 'user.login',
        resourceType: 'session',
        resourceId: 'session-1',
      };
      const mockAuditLog = { id: 'audit-1', ...mockPayload };
      auditRepository.create!.mockReturnValue(mockAuditLog);
      auditRepository.save!.mockResolvedValue(mockAuditLog);

      const result = await service.logSync(mockPayload);

      expect(result).toEqual(mockAuditLog);
    });

    it('should include optional fields when provided', async () => {
      const mockPayload = {
        actorType: ActorType.USER,
        eventType: 'user.update',
        resourceType: 'user',
        resourceId: 'user-1',
        resourceName: 'John Doe',
        changes: { email: { old: 'old@example.com', new: 'new@example.com' } },
        metadata: { source: 'api' },
        errorMessage: 'Validation failed',
        durationMs: 150,
      };
      const mockAuditLog = { id: 'audit-1', ...mockPayload };
      auditRepository.create!.mockReturnValue(mockAuditLog);
      auditRepository.save!.mockResolvedValue(mockAuditLog);

      await service.logSync(mockPayload);

      expect(auditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          resourceName: 'John Doe',
          changes: { email: { old: 'old@example.com', new: 'new@example.com' } },
          metadata: { source: 'api' },
          errorMessage: 'Validation failed',
          durationMs: 150,
        }),
      );
    });
  });

  describe('findByCorrelation', () => {
    it('should find audit logs by correlationId', async () => {
      const mockLogs = [{ id: 'audit-1' }, { id: 'audit-2' }];
      auditRepository.find!.mockResolvedValue(mockLogs);

      const result = await service.findByCorrelation('correlation-123');

      expect(result).toEqual(mockLogs);
      expect(auditRepository.find).toHaveBeenCalledWith({
        where: { correlationId: 'correlation-123' },
        relations: ['actor'],
        order: { createdAt: 'ASC' },
      });
    });

    it('should return empty array when no logs found', async () => {
      auditRepository.find!.mockResolvedValue([]);

      const result = await service.findByCorrelation('nonexistent');

      expect(result).toEqual([]);
    });
  });

  describe('findByResource', () => {
    it('should find audit logs by resource type and id', async () => {
      const mockLogs = [{ id: 'audit-1' }];
      auditRepository.find!.mockResolvedValue(mockLogs);

      const result = await service.findByResource('user', 'user-123');

      expect(result).toEqual(mockLogs);
      expect(auditRepository.find).toHaveBeenCalledWith({
        where: { resourceType: 'user', resourceId: 'user-123' },
        relations: ['actor'],
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('findByActor', () => {
    it('should find audit logs by actorId with default limit', async () => {
      const mockLogs = [{ id: 'audit-1' }];
      auditRepository.find!.mockResolvedValue(mockLogs);

      const result = await service.findByActor('actor-123');

      expect(result).toEqual(mockLogs);
      expect(auditRepository.find).toHaveBeenCalledWith({
        where: { actor: { id: 'actor-123' } },
        relations: ['actor'],
        order: { createdAt: 'DESC' },
        take: 100,
      });
    });

    it('should find audit logs with custom limit', async () => {
      const mockLogs = [{ id: 'audit-1' }];
      auditRepository.find!.mockResolvedValue(mockLogs);

      await service.findByActor('actor-123', 50);

      expect(auditRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 50,
        }),
      );
    });
  });

  describe('findAllPaginated', () => {
    let mockQueryBuilder: MockQueryBuilder<AuditLog>;

    beforeEach(() => {
      mockQueryBuilder = createMockQueryBuilder<AuditLog>();
      auditRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
    });

    it('should use nestjs-typeorm-paginate with default params (page=1, limit=20)', async () => {
      const log = createMockAuditLog({
        actor: { id: 'actor-1', username: 'johndoe', email: 'john@example.com' } as never,
      });
      mockPaginate.mockResolvedValue({
        items: [log],
        meta: {
          itemCount: 1,
          totalItems: 1,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
        links: {},
      });

      const result = await service.findAllPaginated({});

      expect(auditRepository.createQueryBuilder).toHaveBeenCalledWith('audit');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('audit.actor', 'actor');
      expect(mockPaginate).toHaveBeenCalledWith(mockQueryBuilder, { page: 1, limit: 20 });
      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('meta');
    });

    it('should apply search filter on actor email/username/resourceId/ipAddress', async () => {
      mockPaginate.mockResolvedValue({ items: [], meta: {}, links: {} });

      await service.findAllPaginated({ search: 'john' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(LOWER(actor.email) LIKE :search OR LOWER(actor.username) LIKE :search OR audit.resourceId LIKE :search OR CAST(audit.ipAddress AS text) LIKE :search)',
        { search: '%john%' },
      );
    });

    it('should filter by eventTypes (comma separated)', async () => {
      mockPaginate.mockResolvedValue({ items: [], meta: {}, links: {} });

      await service.findAllPaginated({ eventTypes: 'user.login,user.logout' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.eventType IN (:...types)', {
        types: ['user.login', 'user.logout'],
      });
    });

    it('should filter by actorType, actorId, resourceType, resourceId, status, correlationId, ipAddress', async () => {
      mockPaginate.mockResolvedValue({ items: [], meta: {}, links: {} });

      await service.findAllPaginated({
        actorType: ActorType.USER,
        actorId: 'actor-1',
        resourceType: 'user',
        resourceId: 'resource-1',
        status: AuditStatus.SUCCESS,
        correlationId: 'corr-1',
        ipAddress: '10.0.0.1',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.actorType = :actorType', {
        actorType: ActorType.USER,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.actorId = :actorId', {
        actorId: 'actor-1',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.resourceType = :resourceType', {
        resourceType: 'user',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.resourceId = :resourceId', {
        resourceId: 'resource-1',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.status = :status', {
        status: AuditStatus.SUCCESS,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'audit.correlationId = :correlationId',
        { correlationId: 'corr-1' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.ipAddress = :ipAddress', {
        ipAddress: '10.0.0.1',
      });
    });

    it('should filter by date range (from, to)', async () => {
      mockPaginate.mockResolvedValue({ items: [], meta: {}, links: {} });

      const fromDate = '2024-01-01T00:00:00.000Z';
      const toDate = '2024-12-31T23:59:59.999Z';

      await service.findAllPaginated({ from: fromDate, to: toDate });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.createdAt >= :from', {
        from: new Date(fromDate),
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.createdAt <= :to', {
        to: new Date(toDate),
      });
    });

    it('should sort by eventType ASC', async () => {
      mockPaginate.mockResolvedValue({ items: [], meta: {}, links: {} });

      await service.findAllPaginated({
        sortBy: AuditLogSortField.EVENT_TYPE,
        sortOrder: SortOrder.ASC,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('audit.eventType', 'ASC');
    });

    it('should sort by createdAt DESC by default', async () => {
      mockPaginate.mockResolvedValue({ items: [], meta: {}, links: {} });

      await service.findAllPaginated({});

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('audit.createdAt', 'DESC');
    });

    it('should map results using mapToResponseDto', async () => {
      const log = createMockAuditLog({
        id: 'log-1',
        eventType: 'user.login',
        actorType: ActorType.USER,
        resourceType: 'session',
        resourceId: 'session-1',
        status: AuditStatus.SUCCESS,
        correlationId: 'corr-1',
        actor: { id: 'actor-1', username: 'johndoe', email: 'john@example.com' } as never,
      });

      mockPaginate.mockResolvedValue({
        items: [log],
        meta: {
          itemCount: 1,
          totalItems: 1,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
        links: {},
      });

      const result = await service.findAllPaginated({});

      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toEqual(
        expect.objectContaining({
          id: 'log-1',
          eventType: 'user.login',
          actorType: ActorType.USER,
          resourceType: 'session',
          resourceId: 'session-1',
          status: AuditStatus.SUCCESS,
          correlationId: 'corr-1',
          actor: {
            id: 'actor-1',
            username: 'johndoe',
            email: 'john@example.com',
          },
        }),
      );
    });
  });

  describe('findByIdWithDetails', () => {
    it('should return log with related events (filter out self from related)', async () => {
      const mainLog = createMockAuditLog({
        id: 'log-main',
        correlationId: 'shared-corr',
        eventType: 'user.login',
        actor: { id: 'actor-1', username: 'johndoe', email: 'john@example.com' } as never,
      });

      const relatedLog = createMockAuditLog({
        id: 'log-related',
        correlationId: 'shared-corr',
        eventType: 'session.created',
        actor: { id: 'actor-1', username: 'johndoe', email: 'john@example.com' } as never,
      });

      auditRepository.findOne!.mockResolvedValue(mainLog);
      auditRepository.find!.mockResolvedValue([mainLog, relatedLog]);

      const result = await service.findByIdWithDetails('log-main');

      expect(result.id).toBe('log-main');
      expect(result.relatedEvents).toHaveLength(1);
      expect(result.relatedEvents[0].id).toBe('log-related');
      expect(auditRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'log-main' },
        relations: ['actor', 'impersonator'],
      });
      expect(auditRepository.find).toHaveBeenCalledWith({
        where: { correlationId: 'shared-corr' },
        relations: ['actor', 'impersonator'],
        order: { createdAt: 'ASC' },
      });
    });

    it('should throw NotFoundException for non-existent id', async () => {
      auditRepository.findOne!.mockResolvedValue(null);

      await expect(service.findByIdWithDetails('nonexistent-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should include changes and metadata in response', async () => {
      const log = createMockAuditLog({
        id: 'log-detail',
        correlationId: 'detail-corr',
        changes: { email: { old: 'old@example.com', new: 'new@example.com' } },
        metadata: { browser: 'Chrome', os: 'Windows' },
        requestId: 'req-123',
        actor: { id: 'actor-1', username: 'johndoe', email: 'john@example.com' } as never,
      });

      auditRepository.findOne!.mockResolvedValue(log);
      auditRepository.find!.mockResolvedValue([log]);

      const result = await service.findByIdWithDetails('log-detail');

      expect(result.changes).toEqual({ email: { old: 'old@example.com', new: 'new@example.com' } });
      expect(result.metadata).toEqual({ browser: 'Chrome', os: 'Windows' });
      expect(result.requestId).toBe('req-123');
    });
  });

  describe('getStats', () => {
    let mockQueryBuilder: MockQueryBuilder<AuditLog>;

    beforeEach(() => {
      mockQueryBuilder = {
        ...createMockQueryBuilder<AuditLog>(),
        groupBy: jest.fn().mockReturnThis(),
        addGroupBy: jest.fn().mockReturnThis(),
      };
      auditRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
    });

    it('should return all stats fields', async () => {
      const from = new Date('2024-01-01');
      const to = new Date('2024-12-31');

      mockQueryBuilder
        .getRawOne!.mockResolvedValueOnce({ total: '100', success: '90', failure: '10' })
        .mockResolvedValueOnce({ count: '5' });

      mockQueryBuilder
        .getRawMany!.mockResolvedValueOnce([{ date: '2024-01-15', success: '10', failure: '1' }])
        .mockResolvedValueOnce([{ eventType: 'user.login', count: '50' }])
        .mockResolvedValueOnce([{ resourceType: 'user', count: '60' }])
        .mockResolvedValueOnce([{ actorId: 'actor-1', actorUsername: 'johndoe', count: '30' }]);

      auditRepository.find!.mockResolvedValue([
        createMockAuditLog({
          id: 'recent-1',
          eventType: 'user.login',
          resourceType: 'user',
          status: AuditStatus.SUCCESS,
        }),
      ]);

      const result = await service.getStats(from, to);

      expect(result.totalEvents).toBe(100);
      expect(result.successCount).toBe(90);
      expect(result.failureCount).toBe(10);
      expect(result.successRate).toBe(90);
      expect(result.todayCount).toBe(5);
      expect(result.eventsOverTime).toEqual([{ date: '2024-01-15', success: 10, failure: 1 }]);
      expect(result.eventsByType).toEqual([{ eventType: 'user.login', count: 50 }]);
      expect(result.eventsByResourceType).toEqual([{ resourceType: 'user', count: 60 }]);
      expect(result.topActors).toEqual([
        { actorId: 'actor-1', actorUsername: 'johndoe', count: 30 },
      ]);
      expect(result.recentActivity).toHaveLength(1);
      expect(result.recentActivity[0]).toEqual(
        expect.objectContaining({
          id: 'recent-1',
          eventType: 'user.login',
          resourceType: 'user',
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should handle zero events (empty stats)', async () => {
      const from = new Date('2024-01-01');
      const to = new Date('2024-12-31');

      mockQueryBuilder
        .getRawOne!.mockResolvedValueOnce({ total: '0', success: '0', failure: '0' })
        .mockResolvedValueOnce({ count: '0' });

      mockQueryBuilder
        .getRawMany!.mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      auditRepository.find!.mockResolvedValue([]);

      const result = await service.getStats(from, to);

      expect(result.totalEvents).toBe(0);
      expect(result.successCount).toBe(0);
      expect(result.failureCount).toBe(0);
      expect(result.successRate).toBe(0);
      expect(result.todayCount).toBe(0);
      expect(result.eventsOverTime).toEqual([]);
      expect(result.eventsByType).toEqual([]);
      expect(result.eventsByResourceType).toEqual([]);
      expect(result.topActors).toEqual([]);
      expect(result.recentActivity).toEqual([]);
    });
  });

  describe('getDistinctEventTypes', () => {
    let mockQueryBuilder: MockQueryBuilder<AuditLog>;

    beforeEach(() => {
      mockQueryBuilder = {
        ...createMockQueryBuilder<AuditLog>(),
        groupBy: jest.fn().mockReturnThis(),
      };
      auditRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
    });

    it('should return unique event types with counts', async () => {
      mockQueryBuilder.getRawMany!.mockResolvedValue([
        { value: 'user.login', count: '50' },
        { value: 'user.logout', count: '30' },
        { value: 'session.created', count: '20' },
      ]);

      const result = await service.getDistinctEventTypes();

      expect(result).toEqual([
        { value: 'user.login', count: 50 },
        { value: 'user.logout', count: 30 },
        { value: 'session.created', count: 20 },
      ]);
      expect(auditRepository.createQueryBuilder).toHaveBeenCalledWith('audit');
      expect(mockQueryBuilder.select).toHaveBeenCalledWith('audit.eventType', 'value');
      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith('COUNT(*)', 'count');
      expect(mockQueryBuilder.groupBy).toHaveBeenCalledWith('audit.eventType');
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('count', 'DESC');
    });

    it('should return empty array when no logs', async () => {
      mockQueryBuilder.getRawMany!.mockResolvedValue([]);

      const result = await service.getDistinctEventTypes();

      expect(result).toEqual([]);
    });

    it('should apply search filter with leftJoin on actor', async () => {
      mockQueryBuilder.getRawMany!.mockResolvedValue([]);
      (mockQueryBuilder as any).leftJoin = jest.fn().mockReturnThis();

      await service.getDistinctEventTypes({ search: 'test' });

      expect((mockQueryBuilder as any).leftJoin).toHaveBeenCalledWith('audit.actor', 'actor');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(LOWER(actor.email) LIKE :search OR LOWER(actor.username) LIKE :search OR audit.resourceId LIKE :search OR CAST(audit.ipAddress AS text) LIKE :search)',
        { search: '%test%' },
      );
    });

    it('should apply individual filters (actorType, actorId, resourceType, resourceId, status, correlationId, ipAddress)', async () => {
      mockQueryBuilder.getRawMany!.mockResolvedValue([]);

      await service.getDistinctEventTypes({
        actorType: ActorType.USER,
        actorId: 'actor-1',
        resourceType: 'user',
        resourceId: 'resource-1',
        status: AuditStatus.SUCCESS,
        correlationId: 'corr-1',
        ipAddress: '10.0.0.1',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.actorType = :actorType', {
        actorType: ActorType.USER,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.actorId = :actorId', {
        actorId: 'actor-1',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.resourceType = :resourceType', {
        resourceType: 'user',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.resourceId = :resourceId', {
        resourceId: 'resource-1',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.status = :status', {
        status: AuditStatus.SUCCESS,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'audit.correlationId = :correlationId',
        { correlationId: 'corr-1' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.ipAddress = :ipAddress', {
        ipAddress: '10.0.0.1',
      });
    });

    it('should apply date range filters (from, to)', async () => {
      mockQueryBuilder.getRawMany!.mockResolvedValue([]);

      const fromDate = '2024-01-01T00:00:00.000Z';
      const toDate = '2024-12-31T23:59:59.999Z';

      await service.getDistinctEventTypes({ from: fromDate, to: toDate });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.createdAt >= :from', {
        from: new Date(fromDate),
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('audit.createdAt <= :to', {
        to: new Date(toDate),
      });
    });
  });

  describe('exportLogs', () => {
    let mockQueryBuilder: MockQueryBuilder<AuditLog>;

    beforeEach(() => {
      mockQueryBuilder = createMockQueryBuilder<AuditLog>();
      auditRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
    });

    it('should export as JSON format', async () => {
      const logs = [
        createMockAuditLog({ id: 'log-1', eventType: 'user.login' }),
        createMockAuditLog({ id: 'log-2', eventType: 'user.logout' }),
      ];
      mockQueryBuilder.getMany!.mockResolvedValue(logs);

      const result = await service.exportLogs({}, AuditExportFormat.JSON);

      expect(result.contentType).toBe('application/json');
      expect(result.filename).toMatch(/^audit-logs-.*\.json$/);
      const parsed = JSON.parse(result.data.toString());
      expect(parsed).toHaveLength(2);
      expect(parsed[0].id).toBe('log-1');
      expect(parsed[1].id).toBe('log-2');
    });

    it('should export as CSV with proper headers', async () => {
      const log = createMockAuditLog({
        id: 'log-csv',
        eventType: 'user.login',
        actorType: ActorType.USER,
        resourceType: 'session',
        resourceId: 'session-1',
        status: AuditStatus.SUCCESS,
        correlationId: 'corr-csv',
        ipAddress: '192.168.1.1',
      });
      mockQueryBuilder.getMany!.mockResolvedValue([log]);

      const result = await service.exportLogs({}, AuditExportFormat.CSV);

      expect(result.contentType).toBe('text/csv');
      expect(result.filename).toMatch(/^audit-logs-.*\.csv$/);

      const csvContent = result.data.toString();
      const lines = csvContent.split('\n');

      expect(lines[0]).toBe(
        'id,createdAt,actorId,actorType,eventType,resourceType,resourceId,resourceName,status,correlationId,ipAddress,errorMessage,durationMs',
      );
      expect(lines).toHaveLength(2);
      expect(lines[1]).toContain('log-csv');
      expect(lines[1]).toContain('user.login');
    });

    it('should escape CSV values with commas/quotes', async () => {
      const log = createMockAuditLog({
        id: 'log-escape',
        eventType: 'user.login',
        resourceName: 'Resource, with "quotes"',
        errorMessage: 'Error with, comma',
      });
      mockQueryBuilder.getMany!.mockResolvedValue([log]);

      const result = await service.exportLogs({}, AuditExportFormat.CSV);

      const csvContent = result.data.toString();
      const lines = csvContent.split('\n');
      const dataLine = lines[1];

      expect(dataLine).toContain('"Resource, with ""quotes"""');
      expect(dataLine).toContain('"Error with, comma"');
    });

    it('should limit export to 10000 records', async () => {
      mockQueryBuilder.getMany!.mockResolvedValue([]);

      await service.exportLogs({}, AuditExportFormat.JSON);

      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10000);
    });
  });
});
