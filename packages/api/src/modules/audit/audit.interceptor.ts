import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Observable, catchError, tap, throwError } from 'rxjs';

import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { AuditService } from './audit.service';
import { ActorType, AUDIT_METADATA_KEY, AuditStatus } from './constants/audit.constants';
import type { AuditMetadata } from './interfaces/audit.interface';

interface AuthenticatedRequest extends Request {
  user?: ActiveUserData;
}

interface AuditResponse {
  id?: string;
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const auditConfig = this.reflector.get<AuditMetadata>(AUDIT_METADATA_KEY, context.getHandler());

    if (!auditConfig) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const startTime = Date.now();
    const actorId = request.user?.userId;

    return next.handle().pipe(
      tap((response: unknown) => {
        const resourceId =
          (response as AuditResponse)?.id ??
          (request.params as Record<string, string>)?.id ??
          'unknown';

        this.auditService.log({
          eventType: auditConfig.eventType,
          resourceType: auditConfig.resourceType,
          resourceId,
          actorId,
          actorType: ActorType.USER,
          status: AuditStatus.SUCCESS,
          durationMs: Date.now() - startTime,
          metadata: {
            method: request.method,
            path: request.path,
            params: request.params,
          },
        });
      }),
      catchError((error: Error) => {
        const resourceId = (request.params as Record<string, string>)?.id ?? 'unknown';

        this.auditService.log({
          eventType: auditConfig.eventType,
          resourceType: auditConfig.resourceType,
          resourceId,
          actorId,
          actorType: ActorType.USER,
          status: AuditStatus.FAILURE,
          errorMessage: error.message,
          durationMs: Date.now() - startTime,
          metadata: {
            method: request.method,
            path: request.path,
            params: request.params,
          },
        });

        return throwError(() => error);
      }),
    );
  }
}
