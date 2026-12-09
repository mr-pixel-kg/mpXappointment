import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import ms from 'ms';
import { IPaginationMeta, paginate } from 'nestjs-typeorm-paginate';
import { LessThan, Not, Repository } from 'typeorm';

import { SortOrder } from '../../common/enums/sort-order.enum';
import { AuthConfig } from '../../config/auth.config';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { Role } from '../rbac/enums/role.enum';
import { User } from '../users/entities/user.entity';
import { SessionQueryDto, SessionSortField } from './dto/session-query.dto';
import { Session } from './entities/session.entity';
import { TrustedDevice } from './entities/trusted-device.entity';
import { RequestMetadata } from './interfaces/request-metadata.interface';

export const IMPERSONATION_SESSION_TTL_MS = ms('1h');

export interface SessionWithCurrent extends Session {
  isCurrent: boolean;
}

export interface PaginatedSessionsResult {
  items: SessionWithCurrent[];
  meta: IPaginationMeta;
}

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);
  private readonly authConfig: AuthConfig;

  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    @InjectRepository(TrustedDevice)
    private readonly trustedDeviceRepository: Repository<TrustedDevice>,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {
    this.authConfig = this.configService.getOrThrow<AuthConfig>('auth');
    this.logger.debug('SessionsService initialized');
  }

  private generateHash(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  async create(
    userId: string,
    metadata: RequestMetadata,
  ): Promise<{ session: Session; hash: string }> {
    const hash = this.generateHash();
    const expiresIn = ms(this.authConfig.API_JWT_REFRESH_EXPIRES_IN as ms.StringValue);
    const expiresAt = new Date(Date.now() + expiresIn);

    const session = this.sessionRepository.create({
      user: { id: userId } as User,
      hash,
      expiresAt,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      device: metadata.device,
      browser: metadata.browser,
      os: metadata.os,
    });

    const savedSession = await this.sessionRepository.save(session);
    this.logger.debug(`Session created: ${savedSession.id} for user: ${userId}`);

    return { session: savedSession, hash };
  }

  async createImpersonation(
    targetUserId: string,
    impersonatorSessionId: string,
    metadata: RequestMetadata,
  ): Promise<{ session: Session; hash: string }> {
    const hash = this.generateHash();

    const session = this.sessionRepository.create({
      user: { id: targetUserId } as User,
      impersonatorSessionId,
      hash,
      expiresAt: new Date(Date.now() + IMPERSONATION_SESSION_TTL_MS),
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      device: metadata.device,
      browser: metadata.browser,
      os: metadata.os,
    });

    const savedSession = await this.sessionRepository.save(session);
    this.logger.debug(
      `Impersonation session created: ${savedSession.id} for user: ${targetUserId} from session: ${impersonatorSessionId}`,
    );

    return { session: savedSession, hash };
  }

  private isActive(session: Session): boolean {
    if (!session.isValid || session.expiresAt < new Date()) {
      return false;
    }
    if (!session.impersonatorSessionId) {
      return true;
    }
    const impersonatorSession = session.impersonatorSession;
    return (
      !!impersonatorSession &&
      impersonatorSession.isValid &&
      impersonatorSession.expiresAt >= new Date() &&
      impersonatorSession.user?.role === Role.ADMIN
    );
  }

  async findById(sessionId: string): Promise<Session | null> {
    return this.sessionRepository.findOne({
      where: { id: sessionId },
    });
  }

  async findImpersonationContext(sessionId: string): Promise<Session | null> {
    return this.sessionRepository.findOne({
      where: { id: sessionId },
      relations: { user: true, impersonatorSession: { user: true } },
    });
  }

  async findByIdWithUser(sessionId: string): Promise<Session | null> {
    return this.sessionRepository.findOne({
      where: { id: sessionId },
      relations: ['user'],
    });
  }

  async findValidSession(sessionId: string): Promise<Session | null> {
    const session = await this.sessionRepository.findOne({
      where: {
        id: sessionId,
        isValid: true,
      },
      relations: { impersonatorSession: { user: true } },
    });

    if (!session || !this.isActive(session)) {
      return null;
    }

    return session;
  }

  async validateSessionHash(sessionId: string, hash: string): Promise<boolean> {
    const session = await this.sessionRepository.findOne({
      where: {
        id: sessionId,
        hash,
        isValid: true,
      },
      relations: { impersonatorSession: { user: true } },
    });

    if (!session) {
      return false;
    }

    return this.isActive(session);
  }

  async updateHash(sessionId: string): Promise<string> {
    const newHash = this.generateHash();
    const session = await this.sessionRepository.findOne({ where: { id: sessionId } });

    if (session?.impersonatorSessionId) {
      await this.sessionRepository.update(sessionId, { hash: newHash });
      this.logger.debug(`Impersonation session hash updated: ${sessionId}`);
      return newHash;
    }

    const expiresIn = ms(this.authConfig.API_JWT_REFRESH_EXPIRES_IN as ms.StringValue);
    const expiresAt = new Date(Date.now() + expiresIn);

    await this.sessionRepository.update(sessionId, {
      hash: newHash,
      expiresAt,
    });

    this.logger.debug(`Session hash updated: ${sessionId}`);
    return newHash;
  }

  async invalidate(sessionId: string): Promise<void> {
    await this.sessionRepository.update(sessionId, { isValid: false });
    this.logger.debug(`Session invalidated: ${sessionId}`);
  }

  async revokeSessionForUser(userId: string, sessionId: string, isAdmin = false): Promise<void> {
    const session = await this.findByIdWithUser(sessionId);
    if (!session) {
      throw new NotFoundException('Session not found');
    }
    if (!isAdmin && session.user?.id !== userId) {
      throw new ForbiddenException('Not authorized to revoke this session');
    }
    await this.invalidate(sessionId);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.SESSION.REVOKED,
      resourceType: 'session',
      resourceId: sessionId,
      status: AuditStatus.SUCCESS,
    });
  }

  async invalidateAllUserSessions(userId: string): Promise<void> {
    await this.sessionRepository.update(
      { user: { id: userId }, isValid: true },
      { isValid: false },
    );
    this.logger.debug(`All sessions invalidated for user: ${userId}`);
  }

  async invalidateAllExcept(userId: string, sessionId: string, actorId?: string): Promise<void> {
    await this.sessionRepository.update(
      {
        user: { id: userId },
        isValid: true,
        id: Not(sessionId),
      },
      { isValid: false },
    );
    this.logger.debug(`All sessions except ${sessionId} invalidated for user: ${userId}`);

    this.auditService.log({
      actorId: actorId ?? userId,
      actorType: ActorType.USER,
      eventType: EventTypes.SESSION.OTHERS_REVOKED,
      resourceType: 'user',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
      metadata: { keptSessionId: sessionId },
    });
  }

  async findUserSessions(userId: string): Promise<Session[]> {
    return this.sessionRepository.find({
      where: {
        user: { id: userId },
        isValid: true,
      },
      order: { createdAt: 'DESC' },
    });
  }

  async findUserSessionsPaginated(
    userId: string,
    currentSessionId: string,
    query: SessionQueryDto,
  ): Promise<PaginatedSessionsResult> {
    const {
      page = 1,
      limit = 20,
      sort = SessionSortField.CREATED_AT,
      order = SortOrder.DESC,
      search,
    } = query;

    const queryBuilder = this.sessionRepository
      .createQueryBuilder('session')
      .where('session.userId = :userId', { userId })
      .andWhere('session.isValid = :isValid', { isValid: true })
      .andWhere('session.impersonatorSessionId IS NULL');

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(session.browser) LIKE :search OR LOWER(session.os) LIKE :search OR session.ipAddress LIKE :search OR LOWER(session.device) LIKE :search)',
        { search: searchTerm },
      );
    }

    const sortField = this.getSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy(sortField, sortOrder);

    const result = await paginate<Session>(queryBuilder, { page, limit });

    return {
      items: result.items.map((session) => ({
        ...session,
        isCurrent: session.id === currentSessionId,
      })),
      meta: result.meta,
    };
  }

  private getSortField(sort: SessionSortField): string {
    switch (sort) {
      case SessionSortField.EXPIRES_AT:
        return 'session.expiresAt';
      case SessionSortField.CREATED_AT:
      default:
        return 'session.createdAt';
    }
  }

  async cleanupExpired(): Promise<number> {
    const result = await this.sessionRepository.delete({
      expiresAt: LessThan(new Date()),
    });
    const count = result.affected ?? 0;
    if (count > 0) {
      this.logger.debug(`Cleaned up ${count} expired sessions`);
    }
    return count;
  }

  private hashDeviceToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  async findTrustedDevice(userId: string, rawToken: string): Promise<TrustedDevice | null> {
    const tokenHash = this.hashDeviceToken(rawToken);
    return this.trustedDeviceRepository.findOne({
      where: { user: { id: userId }, tokenHash },
    });
  }

  async createTrustedDevice(userId: string, metadata: RequestMetadata): Promise<string> {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashDeviceToken(rawToken);

    const trustedDevice = this.trustedDeviceRepository.create({
      user: { id: userId } as User,
      tokenHash,
      device: metadata.device,
      browser: metadata.browser,
      os: metadata.os,
      ipAddress: metadata.ipAddress,
      lastUsedAt: new Date(),
    });

    await this.trustedDeviceRepository.save(trustedDevice);
    this.logger.debug(`Trusted device created for user: ${userId}`);

    return rawToken;
  }

  async updateTrustedDeviceUsage(deviceId: string, ipAddress?: string): Promise<void> {
    await this.trustedDeviceRepository.update(deviceId, {
      lastUsedAt: new Date(),
      ...(ipAddress && { ipAddress }),
    });
  }
}
