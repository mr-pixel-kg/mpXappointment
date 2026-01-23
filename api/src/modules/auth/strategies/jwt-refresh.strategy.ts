import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { AuthConfig } from '../../../config/auth.config';
import { SessionsService } from '../../sessions/sessions.service';
import { ActiveUserData } from '../interfaces/active-user.interface';
import { JwtRefreshPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    configService: ConfigService,
    private readonly sessionsService: SessionsService,
  ) {
    const authConfig = configService.getOrThrow<AuthConfig>('auth');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: authConfig.API_JWT_REFRESH_SECRET,
      ignoreExpiration: false,
    });
  }

  async validate(payload: JwtRefreshPayload): Promise<ActiveUserData> {
    if (!payload.sessionId || !payload.hash) {
      throw new UnauthorizedException('Invalid refresh token payload');
    }

    const isValid = await this.sessionsService.validateSessionHash(payload.sessionId, payload.hash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const session = await this.sessionsService.findByIdWithUser(payload.sessionId);
    if (!session || !session.user) {
      throw new UnauthorizedException('Session not found');
    }

    return {
      userId: session.user.id,
      sessionId: payload.sessionId,
    };
  }
}
