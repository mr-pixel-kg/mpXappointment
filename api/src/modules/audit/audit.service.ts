import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClsService } from 'nestjs-cls';
import { Repository } from 'typeorm';

import { AuditStatus } from './constants/audit.constants';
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

    const auditLog = this.repository.create({
      ...payload,
      correlationId: context.correlationId,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      actorId: payload.actorId ?? context.userId,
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
      where: { actorId },
      relations: ['actor'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
