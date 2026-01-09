import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClsService } from 'nestjs-cls';

jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

import { createMockClsService } from '../../test/mocks/cls.mock';
import { createMockRepository, type MockRepository } from '../../test/mocks/repository.mock';
import { AuditService } from './audit.service';
import { ActorType, AuditStatus } from './constants/audit.constants';
import { AuditLog } from './entities/audit-log.entity';

describe('AuditService', () => {
  let service: AuditService;
  let auditRepository: MockRepository<AuditLog>;
  let mockClsService: ReturnType<typeof createMockClsService>;

  beforeEach(async () => {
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
          actorId: 'user-1',
        }),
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
        where: { actorId: 'actor-123' },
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
});
