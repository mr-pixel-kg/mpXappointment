import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ClsService } from 'nestjs-cls';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { AuthConfig } from '../../../config/auth.config';
import { AuditContext } from '../../audit/interfaces/audit.interface';
import { SessionsService } from '../../sessions/sessions.service';
import { ActiveUserData } from '../interfaces/active-user.interface';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly sessionsService: SessionsService,
    private readonly cls: ClsService<AuditContext>,
  ) {
    const authConfig = configService.getOrThrow<AuthConfig>('auth');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: authConfig.API_JWT_SECRET,
      ignoreExpiration: false,
    });
  }

  async validate(payload: JwtPayload): Promise<ActiveUserData> {
    if (!payload.sessionId || !payload.sub) {
      throw new UnauthorizedException('Invalid token payload');
    }

    const session = await this.sessionsService.findValidSession(payload.sessionId);
    if (!session) {
      throw new UnauthorizedException('Session invalid or expired');
    }

    if (session.expiresAt < new Date()) {
      throw new UnauthorizedException('Session expired');
    }

    this.cls.set('userId', payload.sub);

    const impersonatorId = session.impersonatorSession?.user?.id;
    if (impersonatorId) {
      this.cls.set('impersonatorId', impersonatorId);
    }

    return {
      userId: payload.sub,
      sessionId: payload.sessionId,
      ...(impersonatorId && { impersonatorId }),
    };
  }
}
