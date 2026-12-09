import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { createMockConfigService } from '../../test/mocks';
import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
} from '../../test/mocks';
import {
  createAdminUser,
  createExpiredSession,
  createMockSession,
  createMockUser,
  resetSessionFactory,
} from '../../test/factories';
import { paginate } from 'nestjs-typeorm-paginate';

import { AuditService } from '../audit/audit.service';
import { Session } from './entities/session.entity';
import { TrustedDevice } from './entities/trusted-device.entity';
import { IMPERSONATION_SESSION_TTL_MS, SessionsService } from './sessions.service';

jest.mock('crypto', () => ({
  randomBytes: jest.fn().mockReturnValue({
    toString: jest
      .fn()
      .mockReturnValue('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  }),
  createHash: jest.fn().mockReturnValue({
    update: jest.fn().mockReturnThis(),
    digest: jest.fn().mockReturnValue('mocked-sha256-hash'),
  }),
}));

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
  }),
}));

describe('SessionsService', () => {
  let service: SessionsService;
  let sessionRepository: MockRepository<Session>;
  let trustedDeviceRepository: MockRepository<TrustedDevice>;
  let mockAuditService: jest.Mocked<AuditService>;

  beforeEach(async () => {
    resetSessionFactory();

    sessionRepository = createMockRepository<Session>();
    trustedDeviceRepository = createMockRepository<TrustedDevice>();
    mockAuditService = {
      log: jest.fn(),
      logSync: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        { provide: getRepositoryToken(Session), useValue: sessionRepository },
        { provide: getRepositoryToken(TrustedDevice), useValue: trustedDeviceRepository },
        { provide: ConfigService, useValue: createMockConfigService() },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<SessionsService>(SessionsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const metadata = {
      ipAddress: '192.168.1.1',
      userAgent: 'Mozilla/5.0',
      device: 'Desktop',
      browser: 'Chrome',
      os: 'Windows',
    };

    it('should create a new session with hash and expiry', async () => {
      const mockSession = createMockSession();
      sessionRepository.create!.mockReturnValue(mockSession);
      sessionRepository.save!.mockResolvedValue(mockSession);

      const result = await service.create('user-1', metadata);

      expect(result).toHaveProperty('session');
      expect(result).toHaveProperty('hash');
      expect(sessionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: { id: 'user-1' },
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0',
          device: 'Desktop',
          browser: 'Chrome',
          os: 'Windows',
          hash: expect.any(String),
          expiresAt: expect.any(Date),
        }),
      );
    });

    it('should set expiry based on config', async () => {
      const mockSession = createMockSession();
      sessionRepository.create!.mockReturnValue(mockSession);
      sessionRepository.save!.mockResolvedValue(mockSession);

      const beforeCreate = Date.now();
      await service.create('user-1', metadata);
      const afterCreate = Date.now();

      const createCall = (sessionRepository.create as jest.Mock).mock.calls[0][0];
      const expiresAt = createCall.expiresAt as Date;

      const sevenDays = 7 * 24 * 60 * 60 * 1000;
      expect(expiresAt.getTime()).toBeGreaterThanOrEqual(beforeCreate + sevenDays - 1000);
      expect(expiresAt.getTime()).toBeLessThanOrEqual(afterCreate + sevenDays + 1000);
    });
  });

  describe('findById', () => {
    it('should return session when found', async () => {
      const mockSession = createMockSession();
      sessionRepository.findOne!.mockResolvedValue(mockSession);

      const result = await service.findById('session-1');

      expect(result).toEqual(mockSession);
      expect(sessionRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'session-1' },
      });
    });

    it('should return null when not found', async () => {
      sessionRepository.findOne!.mockResolvedValue(null);

      const result = await service.findById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findByIdWithUser', () => {
    it('should return session with user relation', async () => {
      const mockSession = createMockSession();
      sessionRepository.findOne!.mockResolvedValue(mockSession);

      const result = await service.findByIdWithUser('session-1');

      expect(result).toEqual(mockSession);
      expect(sessionRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'session-1' },
        relations: ['user'],
      });
    });
  });

  describe('findValidSession', () => {
    it('should return only valid sessions', async () => {
      const mockSession = createMockSession({ isValid: true });
      sessionRepository.findOne!.mockResolvedValue(mockSession);

      const result = await service.findValidSession('session-1');

      expect(result).toEqual(mockSession);
      expect(sessionRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'session-1', isValid: true },
        relations: { impersonatorSession: { user: true } },
      });
    });

    it('should return impersonation session while the impersonator session is active', async () => {
      const adminSession = createMockSession({
        id: 'admin-session',
        user: createAdminUser({ id: 'admin-1' }),
      });
      const impersonation = createMockSession({
        id: 'imp-session',
        impersonatorSessionId: adminSession.id,
        impersonatorSession: adminSession,
      });
      sessionRepository.findOne!.mockResolvedValue(impersonation);

      const result = await service.findValidSession('imp-session');

      expect(result).toBe(impersonation);
    });

    it('should return null for impersonation session when impersonator is no longer an admin', async () => {
      const impersonation = createMockSession({
        impersonatorSessionId: 'admin-session',
        impersonatorSession: createMockSession({
          id: 'admin-session',
          user: createMockUser({ id: 'admin-1' }),
        }),
      });
      sessionRepository.findOne!.mockResolvedValue(impersonation);

      const result = await service.findValidSession(impersonation.id);

      expect(result).toBeNull();
    });

    it('should return null for impersonation session when impersonator session is invalidated', async () => {
      const impersonation = createMockSession({
        impersonatorSessionId: 'admin-session',
        impersonatorSession: createMockSession({ id: 'admin-session', isValid: false }),
      });
      sessionRepository.findOne!.mockResolvedValue(impersonation);

      const result = await service.findValidSession(impersonation.id);

      expect(result).toBeNull();
    });

    it('should return null for impersonation session when impersonator session is expired', async () => {
      const impersonation = createMockSession({
        impersonatorSessionId: 'admin-session',
        impersonatorSession: createExpiredSession({ id: 'admin-session' }),
      });
      sessionRepository.findOne!.mockResolvedValue(impersonation);

      const result = await service.findValidSession(impersonation.id);

      expect(result).toBeNull();
    });

    it('should return null for expired session', async () => {
      sessionRepository.findOne!.mockResolvedValue(createExpiredSession());

      const result = await service.findValidSession('session-1');

      expect(result).toBeNull();
    });

    it('should return null for invalidated session', async () => {
      sessionRepository.findOne!.mockResolvedValue(null);

      const result = await service.findValidSession('invalidated-session');

      expect(result).toBeNull();
    });
  });

  describe('validateSessionHash', () => {
    it('should return true for valid session with matching hash', async () => {
      const mockSession = createMockSession({
        expiresAt: new Date(Date.now() + 3600000),
      });
      sessionRepository.findOne!.mockResolvedValue(mockSession);

      const result = await service.validateSessionHash('session-1', 'valid-hash');

      expect(result).toBe(true);
    });

    it('should return false when session not found', async () => {
      sessionRepository.findOne!.mockResolvedValue(null);

      const result = await service.validateSessionHash('invalid-session', 'hash');

      expect(result).toBe(false);
    });

    it('should return false when session is expired', async () => {
      const expiredSession = createExpiredSession();
      sessionRepository.findOne!.mockResolvedValue(expiredSession);

      const result = await service.validateSessionHash('session-1', 'hash');

      expect(result).toBe(false);
    });

    it('should query with hash and isValid conditions', async () => {
      const mockSession = createMockSession();
      sessionRepository.findOne!.mockResolvedValue(mockSession);

      await service.validateSessionHash('session-1', 'test-hash');

      expect(sessionRepository.findOne).toHaveBeenCalledWith({
        where: {
          id: 'session-1',
          hash: 'test-hash',
          isValid: true,
        },
        relations: { impersonatorSession: { user: true } },
      });
    });

    it('should return false for impersonation session when impersonator session is invalidated', async () => {
      sessionRepository.findOne!.mockResolvedValue(
        createMockSession({
          impersonatorSessionId: 'admin-session',
          impersonatorSession: createMockSession({ id: 'admin-session', isValid: false }),
        }),
      );

      const result = await service.validateSessionHash('session-1', 'hash');

      expect(result).toBe(false);
    });
  });

  describe('createImpersonation', () => {
    it('should create a one hour session linked to the impersonator session', async () => {
      const now = Date.now();
      jest.spyOn(Date, 'now').mockReturnValue(now);
      sessionRepository.create!.mockImplementation((data) => data as Session);
      sessionRepository.save!.mockImplementation((data) =>
        Promise.resolve({ id: 'imp-session', ...data }),
      );

      const result = await service.createImpersonation('target-1', 'admin-session', {
        ipAddress: '127.0.0.1',
        userAgent: 'UA',
      });

      expect(result.hash).toBe('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef');
      expect(sessionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: { id: 'target-1' },
          impersonatorSessionId: 'admin-session',
          expiresAt: new Date(now + IMPERSONATION_SESSION_TTL_MS),
        }),
      );
      expect(IMPERSONATION_SESSION_TTL_MS).toBe(60 * 60 * 1000);
    });
  });

  describe('updateHash', () => {
    it('should update session with new hash and expiry', async () => {
      sessionRepository.findOne!.mockResolvedValue(createMockSession({ id: 'session-1' }));
      sessionRepository.update!.mockResolvedValue({ affected: 1 });

      const result = await service.updateHash('session-1');

      expect(result).toBe('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef');
      expect(sessionRepository.update).toHaveBeenCalledWith('session-1', {
        hash: expect.any(String),
        expiresAt: expect.any(Date),
      });
    });

    it('should rotate only the hash for impersonation sessions so expiry is never extended', async () => {
      sessionRepository.findOne!.mockResolvedValue(
        createMockSession({ id: 'imp-session', impersonatorSessionId: 'admin-session' }),
      );
      sessionRepository.update!.mockResolvedValue({ affected: 1 });

      await service.updateHash('imp-session');

      expect(sessionRepository.update).toHaveBeenCalledWith('imp-session', {
        hash: expect.any(String),
      });
    });
  });

  describe('invalidate', () => {
    it('should set session isValid to false', async () => {
      sessionRepository.update!.mockResolvedValue({ affected: 1 });

      await service.invalidate('session-1');

      expect(sessionRepository.update).toHaveBeenCalledWith('session-1', {
        isValid: false,
      });
    });
  });

  describe('revokeSessionForUser', () => {
    it('should revoke session belonging to user', async () => {
      const mockSession = createMockSession({ userId: 'user-1' });
      sessionRepository.findOne!.mockResolvedValue(mockSession);
      sessionRepository.update!.mockResolvedValue({ affected: 1 });

      await service.revokeSessionForUser('user-1', 'session-1');

      expect(sessionRepository.update).toHaveBeenCalledWith('session-1', {
        isValid: false,
      });
    });

    it('should throw ForbiddenException when session belongs to different user', async () => {
      const mockSession = createMockSession({ userId: 'other-user' });
      sessionRepository.findOne!.mockResolvedValue(mockSession);

      await expect(service.revokeSessionForUser('user-1', 'session-1')).rejects.toThrow(
        new ForbiddenException('Not authorized to revoke this session'),
      );
    });

    it('should throw NotFoundException when session not found', async () => {
      sessionRepository.findOne!.mockResolvedValue(null);

      await expect(service.revokeSessionForUser('user-1', 'invalid')).rejects.toThrow(
        new NotFoundException('Session not found'),
      );
    });

    it('should log audit on successful revocation', async () => {
      const mockSession = createMockSession({ userId: 'user-1' });
      sessionRepository.findOne!.mockResolvedValue(mockSession);
      sessionRepository.update!.mockResolvedValue({ affected: 1 });

      await service.revokeSessionForUser('user-1', 'session-1');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          eventType: 'session.revoked',
          resourceType: 'session',
          resourceId: 'session-1',
          status: 'success',
        }),
      );
    });

    it('should allow admin to revoke session belonging to different user', async () => {
      const mockSession = createMockSession({ userId: 'other-user' });
      sessionRepository.findOne!.mockResolvedValue(mockSession);
      sessionRepository.update!.mockResolvedValue({ affected: 1 });

      await service.revokeSessionForUser('admin-user', 'session-1', true);

      expect(sessionRepository.update).toHaveBeenCalledWith('session-1', {
        isValid: false,
      });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'admin-user',
          eventType: 'session.revoked',
          resourceId: 'session-1',
        }),
      );
    });

    it('should still throw ForbiddenException for non-admin revoking other user session', async () => {
      const mockSession = createMockSession({ userId: 'other-user' });
      sessionRepository.findOne!.mockResolvedValue(mockSession);

      await expect(service.revokeSessionForUser('user-1', 'session-1', false)).rejects.toThrow(
        new ForbiddenException('Not authorized to revoke this session'),
      );
    });
  });

  describe('invalidateAllUserSessions', () => {
    it('should invalidate all valid sessions for user', async () => {
      sessionRepository.update!.mockResolvedValue({ affected: 5 });

      await service.invalidateAllUserSessions('user-1');

      expect(sessionRepository.update).toHaveBeenCalledWith(
        { user: { id: 'user-1' }, isValid: true },
        { isValid: false },
      );
    });
  });

  describe('invalidateAllExcept', () => {
    it('should invalidate all sessions except specified one', async () => {
      sessionRepository.update!.mockResolvedValue({ affected: 4 });

      await service.invalidateAllExcept('user-1', 'keep-session');

      expect(sessionRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          user: { id: 'user-1' },
          isValid: true,
        }),
        { isValid: false },
      );
    });

    it('should pass Not(id) condition to exclude the kept session', async () => {
      sessionRepository.update!.mockResolvedValue({ affected: 3 });

      await service.invalidateAllExcept('user-1', 'session-to-keep');

      const whereArg = (sessionRepository.update as jest.Mock).mock.calls[0][0];
      expect(whereArg).toHaveProperty('id');
      expect(whereArg.id).toBeDefined();
    });
  });

  describe('findUserSessions', () => {
    it('should return all valid sessions for user', async () => {
      const sessions = [createMockSession(), createMockSession()];
      sessionRepository.find!.mockResolvedValue(sessions);

      const result = await service.findUserSessions('user-1');

      expect(result).toEqual(sessions);
      expect(sessionRepository.find).toHaveBeenCalledWith({
        where: { user: { id: 'user-1' }, isValid: true },
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('findUserSessionsPaginated', () => {
    it('should return paginated sessions with isCurrent flag', async () => {
      const session = createMockSession();
      const sessions = [session];
      const mockQueryBuilder = createMockQueryBuilder<Session>();
      sessionRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (paginate as jest.Mock).mockResolvedValue({
        items: sessions,
        meta: {
          itemCount: 1,
          totalItems: 1,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
      });

      const result = await service.findUserSessionsPaginated('user-1', session.id, {
        page: 1,
        limit: 20,
      });

      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('meta');
      expect(result.items[0]).toHaveProperty('isCurrent', true);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('session.userId = :userId', {
        userId: 'user-1',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('session.isValid = :isValid', {
        isValid: true,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'session.impersonatorSessionId IS NULL',
      );
    });

    it('should mark non-current sessions as isCurrent false', async () => {
      const session = createMockSession();
      const sessions = [session];
      const mockQueryBuilder = createMockQueryBuilder<Session>();
      sessionRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (paginate as jest.Mock).mockResolvedValue({
        items: sessions,
        meta: {
          itemCount: 1,
          totalItems: 1,
          itemsPerPage: 20,
          totalPages: 1,
          currentPage: 1,
        },
      });

      const result = await service.findUserSessionsPaginated('user-1', 'different-session-id', {
        page: 1,
        limit: 20,
      });

      expect(result.items[0]).toHaveProperty('isCurrent', false);
    });

    it('should apply sorting', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Session>();
      sessionRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 10,
          totalPages: 0,
          currentPage: 1,
        },
      });

      await service.findUserSessionsPaginated('user-1', 'current-session-id', {
        page: 1,
        limit: 10,
        sort: 'expires_at' as never,
        order: 'asc' as never,
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('session.expiresAt', 'ASC');
    });

    it('should apply search filter on device/browser/os', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Session>();
      sessionRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 20,
          totalPages: 0,
          currentPage: 1,
        },
      });

      await service.findUserSessionsPaginated('user-1', 'current-session-id', {
        page: 1,
        limit: 20,
        search: 'Chrome',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(LOWER(session.browser) LIKE :search OR LOWER(session.os) LIKE :search OR session.ipAddress LIKE :search OR LOWER(session.device) LIKE :search)',
        { search: '%chrome%' },
      );
    });

    it('should trim whitespace from search', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Session>();
      sessionRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (paginate as jest.Mock).mockResolvedValue({
        items: [],
        meta: {
          itemCount: 0,
          totalItems: 0,
          itemsPerPage: 20,
          totalPages: 0,
          currentPage: 1,
        },
      });

      await service.findUserSessionsPaginated('user-1', 'current-session-id', {
        page: 1,
        limit: 20,
        search: '  Firefox  ',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(LOWER(session.browser) LIKE :search OR LOWER(session.os) LIKE :search OR session.ipAddress LIKE :search OR LOWER(session.device) LIKE :search)',
        { search: '%firefox%' },
      );
    });
  });

  describe('cleanupExpired', () => {
    it('should delete expired sessions and return count', async () => {
      sessionRepository.delete!.mockResolvedValue({ affected: 5 });

      const result = await service.cleanupExpired();

      expect(result).toBe(5);
      expect(sessionRepository.delete).toHaveBeenCalledWith({
        expiresAt: expect.any(Object),
      });
    });

    it('should return 0 when no expired sessions', async () => {
      sessionRepository.delete!.mockResolvedValue({ affected: 0 });

      const result = await service.cleanupExpired();

      expect(result).toBe(0);
    });

    it('should handle undefined affected count', async () => {
      sessionRepository.delete!.mockResolvedValue({});

      const result = await service.cleanupExpired();

      expect(result).toBe(0);
    });
  });

  describe('findTrustedDevice', () => {
    it('should find trusted device by userId and hashed token', async () => {
      const mockDevice = { id: 'device-1', tokenHash: 'hashed', device: 'Desktop' };
      trustedDeviceRepository.findOne!.mockResolvedValue(mockDevice);

      const result = await service.findTrustedDevice('user-1', 'raw-token');

      expect(result).toEqual(mockDevice);
      expect(trustedDeviceRepository.findOne).toHaveBeenCalledWith({
        where: { user: { id: 'user-1' }, tokenHash: expect.any(String) },
      });
    });

    it('should return null when no trusted device found', async () => {
      trustedDeviceRepository.findOne!.mockResolvedValue(null);

      const result = await service.findTrustedDevice('user-1', 'unknown-token');

      expect(result).toBeNull();
    });
  });

  describe('createTrustedDevice', () => {
    const metadata = {
      ipAddress: '192.168.1.1',
      userAgent: 'Mozilla/5.0',
      device: 'Desktop',
      browser: 'Chrome',
      os: 'Windows',
    };

    it('should create a trusted device and return raw token', async () => {
      const mockDevice = { id: 'device-1' };
      trustedDeviceRepository.create!.mockReturnValue(mockDevice);
      trustedDeviceRepository.save!.mockResolvedValue(mockDevice);

      const result = await service.createTrustedDevice('user-1', metadata);

      expect(typeof result).toBe('string');
      expect(result.length).toBe(64);
      expect(trustedDeviceRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: { id: 'user-1' },
          tokenHash: expect.any(String),
          device: 'Desktop',
          browser: 'Chrome',
          os: 'Windows',
          ipAddress: '192.168.1.1',
          lastUsedAt: expect.any(Date),
        }),
      );
      expect(trustedDeviceRepository.save).toHaveBeenCalled();
    });
  });

  describe('updateTrustedDeviceUsage', () => {
    it('should update lastUsedAt and ipAddress', async () => {
      trustedDeviceRepository.update!.mockResolvedValue({ affected: 1 });

      await service.updateTrustedDeviceUsage('device-1', '10.0.0.1');

      expect(trustedDeviceRepository.update).toHaveBeenCalledWith('device-1', {
        lastUsedAt: expect.any(Date),
        ipAddress: '10.0.0.1',
      });
    });

    it('should update only lastUsedAt when no ipAddress provided', async () => {
      trustedDeviceRepository.update!.mockResolvedValue({ affected: 1 });

      await service.updateTrustedDeviceUsage('device-1');

      expect(trustedDeviceRepository.update).toHaveBeenCalledWith('device-1', {
        lastUsedAt: expect.any(Date),
      });
    });
  });
});
