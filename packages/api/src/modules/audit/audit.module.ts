import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Request } from 'express';
import type { ClsService } from 'nestjs-cls';
import { ClsModule } from 'nestjs-cls';

import { AuditController } from './audit.controller';
import { AuditInterceptor } from './audit.interceptor';
import { AuditService } from './audit.service';
import { AuditLog } from './entities/audit-log.entity';
import type { AuditContext } from './interfaces/audit.interface';

@Global()
@Module({
  imports: [
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
        idGenerator: (req: Request) =>
          (req.headers['x-correlation-id'] as string | undefined) ?? crypto.randomUUID(),
        setup: (cls, req: Request) => {
          (cls as ClsService<AuditContext>).set('correlationId', cls.getId());
          (cls as ClsService<AuditContext>).set('requestId', crypto.randomUUID());
          (cls as ClsService<AuditContext>).set('ipAddress', req.ip);
          (cls as ClsService<AuditContext>).set('userAgent', req.headers['user-agent']);
        },
      },
    }),
    TypeOrmModule.forFeature([AuditLog]),
  ],
  controllers: [AuditController],
  providers: [
    AuditService,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
  ],
  exports: [AuditService, ClsModule],
})
export class AuditModule {}
