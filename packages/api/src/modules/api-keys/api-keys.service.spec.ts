import { BadRequestException, ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { createHash } from 'crypto';

import { createMockRepository, type MockRepository } from '../../test/mocks';
import { AuditService } from '../audit/audit.service';
import { OrganizationQuota } from '../organizations/entities/organization-quota.entity';
import { ApiKeysService } from './api-keys.service';
import { ApiKey } from './entities/api-key.entity';

function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

describe('ApiKeysService', () => {
  let service: ApiKeysService;
  let apiKeyRepository: MockRepository<ApiKey>;
  let quotaRepository: MockRepository<OrganizationQuota>;
  let mockAuditService: jest.Mocked<AuditService>;

  const organizationId = 'org-1';
  const userId = 'user-1';

  beforeEach(async () => {
    jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

    apiKeyRepository = createMockRepository<ApiKey>();
    quotaRepository = createMockRepository<OrganizationQuota>();

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApiKeysService,
        { provide: getRepositoryToken(ApiKey), useValue: apiKeyRepository },
        { provide: getRepositoryToken(OrganizationQuota), useValue: quotaRepository },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<ApiKeysService>(ApiKeysService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('canManageApiKeys', () => {
    it('returns true when quota is active and apiKeysEnabled', async () => {
      quotaRepository.findOne!.mockResolvedValue({ isActive: true, apiKeysEnabled: true });
      await expect(service.canManageApiKeys(organizationId)).resolves.toBe(true);
    });

    it('returns false when apiKeysEnabled is false', async () => {
      quotaRepository.findOne!.mockResolvedValue({ isActive: true, apiKeysEnabled: false });
      await expect(service.canManageApiKeys(organizationId)).resolves.toBe(false);
    });

    it('returns false when there is no quota', async () => {
      quotaRepository.findOne!.mockResolvedValue(null);
      await expect(service.canManageApiKeys(organizationId)).resolves.toBe(false);
    });
  });

  describe('create', () => {
    beforeEach(() => {
      quotaRepository.findOne!.mockResolvedValue({ isActive: true, apiKeysEnabled: true });
      apiKeyRepository.findOne!.mockResolvedValue(null);
      apiKeyRepository.create!.mockImplementation((value) => value);
      apiKeyRepository.save!.mockImplementation((value) => ({ ...value, id: 'key-1' }));
    });

    it('rejects when API keys are not enabled', async () => {
      quotaRepository.findOne!.mockResolvedValue({ isActive: true, apiKeysEnabled: false });
      await expect(
        service.create(organizationId, userId, { name: 'k', scopes: ['organization:org.read'] }, [
          'organization:org.read',
        ]),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects a scope the creator does not have', async () => {
      await expect(
        service.create(organizationId, userId, { name: 'k', scopes: ['organization:org.read'] }, [
          'calendar:calendar.read',
        ]),
      ).rejects.toThrow('Scope exceeds your permissions');
    });

    it('rejects a scope that is not in the API-key allow-list, even for a global admin', async () => {
      await expect(
        service.create(
          organizationId,
          userId,
          { name: 'k', scopes: ['calendar:calendar.update'] },
          null,
        ),
      ).rejects.toThrow('Scope is not allowed for API keys');
    });

    it('rejects a global-scoped scope at creation', async () => {
      await expect(
        service.create(organizationId, userId, { name: 'k', scopes: ['global:users.read'] }, null),
      ).rejects.toThrow('Scope is not allowed for API keys');
    });

    it('returns a prefixed key and a last4 matching the secret', async () => {
      apiKeyRepository.findOne!.mockImplementation((options) => {
        if (options?.where?.lookupId) return Promise.resolve(null);
        return Promise.resolve({
          id: 'key-1',
          name: 'k',
          last4: '',
          scopes: ['organization:org.read'],
          status: 'active',
          expiresAt: null,
          lastUsedAt: null,
          revokedAt: null,
          createdBy: { id: userId, email: 'a@b.c' },
          organization: { id: organizationId },
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      });

      let savedLast4 = '';
      apiKeyRepository.save!.mockImplementation((value) => {
        savedLast4 = value.last4;
        return { ...value, id: 'key-1' };
      });

      const result = await service.create(
        organizationId,
        userId,
        { name: 'k', scopes: ['organization:org.read'] },
        ['organization:org.read'],
      );

      expect(result.key).toMatch(/^mpx_[0-9a-f]{16}_[0-9a-f]{64}$/);
      const secret = result.key.split('_')[2];
      expect(savedLast4).toBe(secret.slice(-4));
      expect(mockAuditService.log).toHaveBeenCalled();
    });

    it('allows an allow-listed scope for a global admin bypassing the subset check', async () => {
      apiKeyRepository.findOne!.mockImplementation((options) => {
        if (options?.where?.lookupId) return Promise.resolve(null);
        return Promise.resolve({
          id: 'key-1',
          name: 'k',
          last4: '',
          scopes: ['calendar:calendar.read'],
          createdBy: { id: userId, email: 'a@b.c' },
          organization: { id: organizationId },
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      });

      await expect(
        service.create(
          organizationId,
          userId,
          { name: 'k', scopes: ['calendar:calendar.read'] },
          null,
        ),
      ).resolves.toHaveProperty('key');
    });
  });

  describe('validateRawKey', () => {
    const lookupId = 'abcdef0123456789';
    const secret = 'a'.repeat(64);
    const rawKey = `mpx_${lookupId}_${secret}`;

    function buildKey(overrides: Partial<ApiKey> = {}): ApiKey {
      return {
        id: 'key-1',
        lookupId,
        secretHash: hashSecret(secret),
        scopes: ['organization:org.read'],
        expiresAt: null,
        revokedAt: null,
        createdBy: { id: userId } as ApiKey['createdBy'],
        organization: { id: organizationId },
        ...overrides,
      } as ApiKey;
    }

    it('returns null for a non-mpx prefix', async () => {
      await expect(service.validateRawKey('eyJ.jwt.token')).resolves.toBeNull();
    });

    it('returns null for a malformed key', async () => {
      await expect(service.validateRawKey('mpx_onlyonepart')).resolves.toBeNull();
    });

    it('returns null for an unknown lookupId', async () => {
      apiKeyRepository.findOne!.mockResolvedValue(null);
      await expect(service.validateRawKey(rawKey)).resolves.toBeNull();
    });

    it('returns null when the secret does not match', async () => {
      apiKeyRepository.findOne!.mockResolvedValue(
        buildKey({ secretHash: hashSecret('different') }),
      );
      await expect(service.validateRawKey(rawKey)).resolves.toBeNull();
    });

    it('returns null for a revoked key', async () => {
      apiKeyRepository.findOne!.mockResolvedValue(buildKey({ revokedAt: new Date() }));
      await expect(service.validateRawKey(rawKey)).resolves.toBeNull();
    });

    it('returns null for an expired key', async () => {
      apiKeyRepository.findOne!.mockResolvedValue(
        buildKey({ expiresAt: new Date(Date.now() - 1000) }),
      );
      await expect(service.validateRawKey(rawKey)).resolves.toBeNull();
    });

    it('returns null when the creator is gone', async () => {
      apiKeyRepository.findOne!.mockResolvedValue(buildKey({ createdBy: null }));
      await expect(service.validateRawKey(rawKey)).resolves.toBeNull();
    });

    it('returns the key for a valid secret', async () => {
      const key = buildKey();
      apiKeyRepository.findOne!.mockResolvedValue(key);
      await expect(service.validateRawKey(rawKey)).resolves.toBe(key);
    });
  });

  describe('touchLastUsed', () => {
    it('skips the write when used within the throttle window', async () => {
      const apiKey = { id: 'key-1', lastUsedAt: new Date() } as ApiKey;
      await service.touchLastUsed(apiKey);
      expect(apiKeyRepository.update).not.toHaveBeenCalled();
    });

    it('writes when last used is stale', async () => {
      const apiKey = {
        id: 'key-1',
        lastUsedAt: new Date(Date.now() - 120_000),
      } as ApiKey;
      await service.touchLastUsed(apiKey);
      expect(apiKeyRepository.update).toHaveBeenCalledWith('key-1', expect.any(Object));
    });

    it('writes when never used', async () => {
      const apiKey = { id: 'key-1', lastUsedAt: null } as ApiKey;
      await service.touchLastUsed(apiKey);
      expect(apiKeyRepository.update).toHaveBeenCalled();
    });
  });

  describe('revoke', () => {
    it('soft-revokes a key by setting revokedAt', async () => {
      const apiKey = {
        id: 'key-1',
        name: 'k',
        revokedAt: null,
        scopes: [],
        createdBy: null,
        organization: { id: organizationId },
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as ApiKey;
      apiKeyRepository.findOne!.mockResolvedValue(apiKey);
      apiKeyRepository.save!.mockImplementation((value) => value);

      await service.revoke(organizationId, 'key-1', userId);

      expect(apiKey.revokedAt).toBeInstanceOf(Date);
      expect(mockAuditService.log).toHaveBeenCalled();
    });

    it('rejects revoking an already revoked key', async () => {
      apiKeyRepository.findOne!.mockResolvedValue({
        id: 'key-1',
        revokedAt: new Date(),
        organization: { id: organizationId },
      });
      await expect(service.revoke(organizationId, 'key-1', userId)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('throws when the key belongs to a different organization', async () => {
      apiKeyRepository.findOne!.mockResolvedValue({
        id: 'key-1',
        revokedAt: null,
        organization: { id: 'other-org' },
      });
      await expect(service.revoke(organizationId, 'key-1', userId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('softDelete', () => {
    it('soft-deletes a revoked key', async () => {
      apiKeyRepository.findOne!.mockResolvedValue({
        id: 'key-1',
        name: 'k',
        revokedAt: new Date(),
        organization: { id: organizationId },
      });

      await service.softDelete(organizationId, 'key-1', userId);

      expect(apiKeyRepository.softDelete).toHaveBeenCalledWith('key-1');
      expect(mockAuditService.log).toHaveBeenCalled();
    });

    it('rejects deleting a key that is not revoked', async () => {
      apiKeyRepository.findOne!.mockResolvedValue({
        id: 'key-1',
        revokedAt: null,
        organization: { id: organizationId },
      });

      await expect(service.softDelete(organizationId, 'key-1', userId)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(apiKeyRepository.softDelete).not.toHaveBeenCalled();
    });

    it('throws when the key belongs to a different organization', async () => {
      apiKeyRepository.findOne!.mockResolvedValue({
        id: 'key-1',
        revokedAt: new Date(),
        organization: { id: 'other-org' },
      });

      await expect(service.softDelete(organizationId, 'key-1', userId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
