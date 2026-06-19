import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { OrganizationQuota } from '../organizations/entities/organization-quota.entity';
import { Permission } from '../rbac/rbac.types';
import { ApiKeyQueryDto } from './dto/api-key-query.dto';
import { ApiKeyResponseDto, ApiKeyStatus } from './dto/api-key-response.dto';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { PaginatedApiKeyResponseDto } from './dto/paginated-api-key-response.dto';
import { ApiKey } from './entities/api-key.entity';

const API_KEY_PREFIX = 'mpx';
const LAST_USED_THROTTLE_MS = 60_000;

const API_KEY_ALLOWED_SCOPES = new Set<string>([
  'calendar:calendar.read',
  'calendar:availability.read',
  'organization:calendars.read',
  'organization:forms.read',
  'organization:org.read',
]);

interface CreateApiKeyResult {
  key: string;
  record: ApiKeyResponseDto;
}

@Injectable()
export class ApiKeysService {
  private readonly logger = new Logger(ApiKeysService.name);

  constructor(
    @InjectRepository(ApiKey)
    private readonly repository: Repository<ApiKey>,
    @InjectRepository(OrganizationQuota)
    private readonly quotaRepository: Repository<OrganizationQuota>,
    private readonly auditService: AuditService,
  ) {}

  private hashSecret(secret: string): string {
    return createHash('sha256').update(secret).digest('hex');
  }

  private generateLookupId(): string {
    return randomBytes(8).toString('hex');
  }

  private generateSecret(): string {
    return randomBytes(32).toString('hex');
  }

  private async generateUniqueLookupId(): Promise<string> {
    for (let i = 0; i < 5; i++) {
      const lookupId = this.generateLookupId();
      const exists = await this.repository.findOne({ where: { lookupId }, withDeleted: true });
      if (!exists) return lookupId;
    }
    throw new InternalServerErrorException('Failed to generate unique API key identifier');
  }

  private resolveStatus(key: ApiKey): ApiKeyStatus {
    if (key.revokedAt) return 'revoked';
    if (key.expiresAt && key.expiresAt < new Date()) return 'expired';
    return 'active';
  }

  toResponse(key: ApiKey): ApiKeyResponseDto {
    return {
      id: key.id,
      name: key.name,
      last4: key.last4,
      scopes: key.scopes,
      status: this.resolveStatus(key),
      expiresAt: key.expiresAt,
      lastUsedAt: key.lastUsedAt,
      revokedAt: key.revokedAt,
      createdBy: key.createdBy ? { id: key.createdBy.id, email: key.createdBy.email } : null,
      createdAt: key.createdAt,
      updatedAt: key.updatedAt,
    };
  }

  async canManageApiKeys(organizationId: string): Promise<boolean> {
    const quota = await this.quotaRepository.findOne({
      where: { organization: { id: organizationId } },
    });
    return !!quota && quota.isActive && quota.apiKeysEnabled;
  }

  async create(
    organizationId: string,
    createdByUserId: string,
    dto: CreateApiKeyDto,
    creatorPermissions: string[] | null,
  ): Promise<CreateApiKeyResult> {
    if (!(await this.canManageApiKeys(organizationId))) {
      throw new ForbiddenException('API keys are not enabled for this organization');
    }

    for (const scope of dto.scopes) {
      if (!API_KEY_ALLOWED_SCOPES.has(scope)) {
        throw new ForbiddenException(`Scope is not allowed for API keys: ${scope}`);
      }
    }

    if (creatorPermissions !== null) {
      const allowed = new Set(creatorPermissions);
      for (const scope of dto.scopes) {
        if (!allowed.has(scope)) {
          throw new ForbiddenException(`Scope exceeds your permissions: ${scope}`);
        }
      }
    }

    const lookupId = await this.generateUniqueLookupId();
    const secret = this.generateSecret();
    const secretHash = this.hashSecret(secret);
    const last4 = secret.slice(-4);

    const expiresAt = dto.expiresInDays
      ? new Date(Date.now() + dto.expiresInDays * 86_400_000)
      : null;

    const apiKey = this.repository.create({
      organization: { id: organizationId },
      createdBy: { id: createdByUserId },
      name: dto.name,
      lookupId,
      secretHash,
      last4,
      scopes: dto.scopes as Permission[],
      expiresAt,
    });

    const saved = await this.repository.save(apiKey);

    this.auditService.log({
      actorId: createdByUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.API_KEY.CREATED,
      resourceType: 'api_key',
      resourceId: saved.id,
      resourceName: dto.name,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId, scopes: dto.scopes, lookupId },
    });

    this.logger.debug(`API key created: ${saved.id} for organization ${organizationId}`);

    const record = await this.findOne(saved.id, organizationId);

    return {
      key: `${API_KEY_PREFIX}_${lookupId}_${secret}`,
      record: this.toResponse(record),
    };
  }

  async findAllByOrg(
    organizationId: string,
    query: ApiKeyQueryDto,
  ): Promise<PaginatedApiKeyResponseDto> {
    const { page = 1, limit = 20, search, status } = query;

    const qb = this.repository
      .createQueryBuilder('apiKey')
      .leftJoinAndSelect('apiKey.createdBy', 'createdBy')
      .where('apiKey.organizationId = :organizationId', { organizationId });

    if (search) {
      qb.andWhere('apiKey.name ILIKE :search', { search: `%${search}%` });
    }

    if (status === 'revoked') {
      qb.andWhere('apiKey.revokedAt IS NOT NULL');
    } else if (status === 'expired') {
      qb.andWhere('apiKey.revokedAt IS NULL');
      qb.andWhere('apiKey.expiresAt IS NOT NULL AND apiKey.expiresAt < NOW()');
    } else if (status === 'active') {
      qb.andWhere('apiKey.revokedAt IS NULL');
      qb.andWhere('(apiKey.expiresAt IS NULL OR apiKey.expiresAt >= NOW())');
    }

    qb.orderBy('apiKey.createdAt', 'DESC');

    const result = await paginate<ApiKey>(qb, { page, limit });

    return {
      items: result.items.map((key) => this.toResponse(key)),
      meta: {
        itemCount: result.meta.itemCount,
        totalItems: result.meta.totalItems,
        itemsPerPage: result.meta.itemsPerPage,
        totalPages: result.meta.totalPages,
        currentPage: result.meta.currentPage,
      },
    };
  }

  async findOne(id: string, organizationId: string): Promise<ApiKey> {
    const apiKey = await this.repository.findOne({
      where: { id },
      relations: ['createdBy', 'organization'],
    });

    if (!apiKey || apiKey.organization.id !== organizationId) {
      throw new NotFoundException('API key not found');
    }

    return apiKey;
  }

  async revoke(organizationId: string, keyId: string, userId: string): Promise<ApiKeyResponseDto> {
    const apiKey = await this.findOne(keyId, organizationId);

    if (apiKey.revokedAt) {
      throw new BadRequestException('API key is already revoked');
    }

    apiKey.revokedAt = new Date();
    await this.repository.save(apiKey);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.API_KEY.REVOKED,
      resourceType: 'api_key',
      resourceId: keyId,
      resourceName: apiKey.name,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId },
    });

    return this.toResponse(apiKey);
  }

  async softDelete(organizationId: string, keyId: string, userId: string): Promise<void> {
    const apiKey = await this.findOne(keyId, organizationId);

    if (!apiKey.revokedAt) {
      throw new BadRequestException('API key must be revoked before it can be deleted');
    }

    await this.repository.softDelete(apiKey.id);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.API_KEY.DELETED,
      resourceType: 'api_key',
      resourceId: keyId,
      resourceName: apiKey.name,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId },
    });
  }

  async validateRawKey(rawKey: string): Promise<ApiKey | null> {
    const parts = rawKey.split('_');
    if (parts.length !== 3 || parts[0] !== API_KEY_PREFIX) {
      return null;
    }

    const [, lookupId, secret] = parts;

    const apiKey = await this.repository.findOne({
      where: { lookupId },
      relations: ['createdBy', 'organization'],
    });

    if (!apiKey) return null;

    const expected = Buffer.from(apiKey.secretHash);
    const actual = Buffer.from(this.hashSecret(secret));
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return null;
    }

    if (apiKey.revokedAt) return null;
    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) return null;
    if (!apiKey.createdBy) return null;

    return apiKey;
  }

  async touchLastUsed(apiKey: ApiKey): Promise<void> {
    const now = Date.now();
    if (apiKey.lastUsedAt && now - apiKey.lastUsedAt.getTime() < LAST_USED_THROTTLE_MS) {
      return;
    }
    try {
      await this.repository.update(apiKey.id, { lastUsedAt: new Date() });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.debug(`Failed to update lastUsedAt for API key ${apiKey.id}: ${message}`);
    }
  }
}
