import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';

import { IS_PUBLIC_KEY } from '../../auth/decorators/public.decorator';
import { ActiveUserData } from '../../auth/interfaces/active-user.interface';
import { ApiKeysService } from '../api-keys.service';

interface AuthenticatedRequest extends Request {
  user?: ActiveUserData;
}

@Injectable()
export class CombinedAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,
    private readonly apiKeysService: ApiKeysService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;
    const token =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;

    if (token && token.startsWith('mpx_')) {
      const apiKey = await this.apiKeysService.validateRawKey(token);
      if (!apiKey || !apiKey.createdBy) {
        throw new UnauthorizedException('Invalid API key');
      }

      request.user = {
        userId: apiKey.createdBy.id,
        sessionId: null,
        apiKeyId: apiKey.id,
        apiKeyScopes: apiKey.scopes,
        apiKeyOrganizationId: apiKey.organization.id,
      };

      void this.apiKeysService.touchLastUsed(apiKey);

      return true;
    }

    return (await super.canActivate(context)) as boolean;
  }
}
