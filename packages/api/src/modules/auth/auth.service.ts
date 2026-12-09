import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { plainToInstance } from 'class-transformer';
import ms from 'ms';

import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { AuthConfig } from '../../config/auth.config';
import { MailService } from '../mail/mail.service';
import { Role } from '../rbac/enums/role.enum';
import { RequestMetadata } from '../sessions/interfaces/request-metadata.interface';
import { Session } from '../sessions/entities/session.entity';
import { SessionsService } from '../sessions/sessions.service';
import { TwoFactorService } from '../two-factor/two-factor.service';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { ImpersonationStatusDto } from './dto/impersonation-status.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly authConfig: AuthConfig;

  constructor(
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly twoFactorService: TwoFactorService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    private readonly auditService: AuditService,
  ) {
    this.authConfig = this.configService.getOrThrow<AuthConfig>('auth');
  }

  async register(dto: RegisterDto, metadata: RequestMetadata): Promise<{ message: string }> {
    const startTime = Date.now();

    const user = await this.usersService.create({
      username: dto.username,
      email: dto.email,
      password: dto.password,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });

    const verificationToken = await this.usersService.generateVerificationToken(user.id);

    this.mailService.sendVerificationEmail(user, verificationToken).catch((error: Error) => {
      this.logger.error(`Failed to send verification email: ${error.message}`, error.stack);
    });

    this.auditService.log({
      actorId: user.id,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.REGISTERED,
      resourceType: 'user',
      resourceId: user.id,
      status: AuditStatus.SUCCESS,
      durationMs: Date.now() - startTime,
      metadata: { ...metadata },
    });

    return { message: 'Registration successful. Please check your email to verify your account.' };
  }

  async login(dto: LoginDto, metadata: RequestMetadata): Promise<AuthResponseDto> {
    const startTime = Date.now();

    const user = await this.usersService.validateCredentials(dto.email, dto.password);
    if (!user) {
      this.auditService.log({
        actorType: ActorType.USER,
        eventType: EventTypes.USER.LOGIN,
        resourceType: 'auth',
        resourceId: dto.email,
        status: AuditStatus.FAILURE,
        errorMessage: 'Invalid credentials',
        durationMs: Date.now() - startTime,
        metadata: { email: dto.email, ...metadata },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.emailVerifiedAt) {
      throw new UnauthorizedException('Please verify your email before logging in');
    }

    if (user.twoFactorEnabled) {
      if (dto.deviceToken) {
        const trustedDevice = await this.sessionsService.findTrustedDevice(
          user.id,
          dto.deviceToken,
        );
        if (trustedDevice) {
          this.sessionsService
            .updateTrustedDeviceUsage(trustedDevice.id, metadata.ipAddress)
            .catch((error: Error) => {
              this.logger.error(
                `Failed to update trusted device usage: ${error.message}`,
                error.stack,
              );
            });

          return this.completeLogin(user, metadata, startTime, false);
        }
      }

      const { challengeToken, method } = await this.twoFactorService.createChallenge(
        user,
        dto.rememberDevice ?? false,
        metadata,
      );

      this.auditService.log({
        actorId: user.id,
        actorType: ActorType.USER,
        eventType: EventTypes.USER.LOGIN,
        resourceType: 'auth',
        resourceId: user.id,
        status: AuditStatus.SUCCESS,
        durationMs: Date.now() - startTime,
        metadata: { ...metadata, twoFactorRequired: true },
      });

      const response = new AuthResponseDto();
      response.twoFactorRequired = true;
      response.challengeToken = challengeToken;
      response.twoFactorMethod = method;
      return response;
    }

    const authResponse = await this.completeLogin(user, metadata, startTime, false);
    await this.handleDeviceTrust(user, dto, metadata, authResponse);
    return authResponse;
  }

  async completeTwoFactorLogin(
    challengeToken: string,
    code: string,
    method: string,
    rememberDevice: boolean,
    metadata: RequestMetadata,
  ): Promise<AuthResponseDto> {
    const startTime = Date.now();

    const challenge = await this.twoFactorService.verifyChallenge(challengeToken, code, method);
    const user = challenge.user;
    const challengeMetadata = (challenge.metadata as unknown as RequestMetadata) ?? metadata;

    const authResponse = await this.completeLogin(user, challengeMetadata, startTime, true);

    if (rememberDevice) {
      authResponse.deviceToken = await this.sessionsService.createTrustedDevice(
        user.id,
        challengeMetadata,
      );
    }

    this.sendLoginNotification(user, challengeMetadata);

    return authResponse;
  }

  async refresh(userId: string, sessionId: string): Promise<AuthResponseDto> {
    const session = await this.sessionsService.findByIdWithUser(sessionId);
    if (!session || !session.user) {
      throw new UnauthorizedException('Session not found');
    }

    const newHash = await this.sessionsService.updateHash(sessionId);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.SESSION.REFRESHED,
      resourceType: 'session',
      resourceId: sessionId,
      status: AuditStatus.SUCCESS,
    });

    return this.generateTokens(session.user, session, newHash);
  }

  async logout(sessionId: string): Promise<void> {
    const session = await this.sessionsService.findByIdWithUser(sessionId);
    if (session) {
      await this.sessionsService.invalidate(sessionId);
      if (session.impersonatorSessionId) {
        await this.sessionsService.invalidate(session.impersonatorSessionId);
      }

      this.auditService.log({
        actorId: session.user.id,
        actorType: ActorType.USER,
        eventType: EventTypes.USER.LOGOUT,
        resourceType: 'session',
        resourceId: sessionId,
        status: AuditStatus.SUCCESS,
      });
    }
  }

  async impersonate(
    impersonatorId: string,
    impersonatorSessionId: string,
    targetUserId: string,
    metadata: RequestMetadata,
  ): Promise<AuthResponseDto> {
    const impersonatorSession = await this.sessionsService.findValidSession(impersonatorSessionId);
    if (!impersonatorSession) {
      throw new UnauthorizedException('Session invalid or expired');
    }
    if (impersonatorSession.impersonatorSessionId) {
      throw new BadRequestException('Stop the current impersonation before starting a new one');
    }
    if (impersonatorId === targetUserId) {
      throw new BadRequestException('You cannot impersonate yourself');
    }

    const target = await this.usersService.findById(targetUserId);
    if (target.role === Role.ADMIN) {
      throw new ForbiddenException('Administrators cannot be impersonated');
    }

    const { session, hash } = await this.sessionsService.createImpersonation(
      target.id,
      impersonatorSession.id,
      metadata,
    );

    this.auditService.log({
      actorId: impersonatorId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.IMPERSONATION_STARTED,
      resourceType: 'user',
      resourceId: target.id,
      resourceName: target.email,
      status: AuditStatus.SUCCESS,
      metadata: { sessionId: session.id, expiresAt: session.expiresAt.toISOString() },
    });

    return this.generateTokens(target, session, hash);
  }

  async stopImpersonation(sessionId: string): Promise<AuthResponseDto> {
    const session = await this.sessionsService.findImpersonationContext(sessionId);
    if (!session?.impersonatorSession) {
      throw new BadRequestException('No active impersonation');
    }

    await this.sessionsService.invalidate(session.id);

    const impersonatorSession = await this.sessionsService.findValidSession(
      session.impersonatorSession.id,
    );
    if (!impersonatorSession) {
      throw new UnauthorizedException('Original session invalid or expired');
    }

    const impersonator = session.impersonatorSession.user;
    if (impersonator?.role !== Role.ADMIN) {
      throw new UnauthorizedException('Original session is no longer authorized');
    }

    const newHash = await this.sessionsService.updateHash(impersonatorSession.id);

    this.auditService.log({
      actorId: impersonator.id,
      impersonatorId: null,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.IMPERSONATION_STOPPED,
      resourceType: 'user',
      resourceId: session.user.id,
      resourceName: session.user.email,
      status: AuditStatus.SUCCESS,
      metadata: { sessionId: session.id },
    });

    return this.generateTokens(impersonator, impersonatorSession, newHash);
  }

  async getImpersonationStatus(sessionId: string): Promise<ImpersonationStatusDto> {
    const session = await this.sessionsService.findImpersonationContext(sessionId);
    const impersonator = session?.impersonatorSession?.user;
    if (!session || !impersonator) {
      return { active: false, impersonator: null, expiresAt: null };
    }

    return {
      active: true,
      impersonator: {
        id: impersonator.id,
        username: impersonator.username,
        email: impersonator.email,
        firstName: impersonator.firstName ?? null,
        lastName: impersonator.lastName ?? null,
      },
      expiresAt: session.expiresAt,
    };
  }

  async logoutAll(userId: string, currentSessionId?: string): Promise<void> {
    if (currentSessionId) {
      await this.sessionsService.invalidateAllExcept(userId, currentSessionId);
    } else {
      await this.sessionsService.invalidateAllUserSessions(userId);
    }

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.LOGOUT,
      resourceType: 'user',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
      metadata: { logoutAll: true, keptSession: currentSessionId },
    });
  }

  async verifyEmail(dto: VerifyEmailDto): Promise<{ message: string }> {
    const user = await this.usersService.verifyEmail(dto.token);

    this.auditService.log({
      actorId: user.id,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.EMAIL_VERIFIED,
      resourceType: 'user',
      resourceId: user.id,
      status: AuditStatus.SUCCESS,
    });

    this.mailService.sendWelcomeEmail(user).catch((error: Error) => {
      this.logger.error(`Failed to send welcome email: ${error.message}`, error.stack);
    });

    return { message: 'Email verified successfully. You can now log in.' };
  }

  async resendVerification(dto: ResendVerificationDto): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      return {
        message: 'If an account exists with this email, a verification email has been sent.',
      };
    }

    if (user.emailVerifiedAt) {
      return { message: 'Email is already verified. You can log in.' };
    }

    const token = await this.usersService.generateVerificationToken(user.id);

    this.mailService.sendVerificationEmail(user, token).catch((error: Error) => {
      this.logger.error(`Failed to send verification email: ${error.message}`, error.stack);
    });

    return { message: 'If an account exists with this email, a verification email has been sent.' };
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const token = await this.usersService.generatePasswordResetToken(dto.email);

    if (token) {
      const user = await this.usersService.findByEmail(dto.email);
      if (user) {
        this.mailService.sendPasswordResetEmail(user, token).catch((error: Error) => {
          this.logger.error(`Failed to send password reset email: ${error.message}`, error.stack);
        });
      }
    }

    return {
      message: 'If an account exists with this email, a password reset link has been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const user = await this.usersService.resetPassword(dto.token, dto.newPassword);

    await this.sessionsService.invalidateAllUserSessions(user.id);

    this.auditService.log({
      actorId: user.id,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.PASSWORD_RESET,
      resourceType: 'user',
      resourceId: user.id,
      status: AuditStatus.SUCCESS,
    });

    return { message: 'Password reset successfully. Please log in with your new password.' };
  }

  private async completeLogin(
    user: User,
    metadata: RequestMetadata,
    startTime: number,
    skipAudit: boolean,
  ): Promise<AuthResponseDto> {
    const { session, hash } = await this.sessionsService.create(user.id, metadata);
    const response = await this.generateTokens(user, session, hash);

    if (!skipAudit) {
      this.auditService.log({
        actorId: user.id,
        actorType: ActorType.USER,
        eventType: EventTypes.USER.LOGIN,
        resourceType: 'session',
        resourceId: session.id,
        status: AuditStatus.SUCCESS,
        durationMs: Date.now() - startTime,
        metadata: { ...metadata },
      });
    }

    return response;
  }

  private async handleDeviceTrust(
    user: User,
    dto: LoginDto,
    metadata: RequestMetadata,
    response: AuthResponseDto,
  ): Promise<void> {
    let isNewDevice = true;

    if (dto.deviceToken) {
      const trustedDevice = await this.sessionsService.findTrustedDevice(user.id, dto.deviceToken);
      if (trustedDevice) {
        isNewDevice = false;
        this.sessionsService
          .updateTrustedDeviceUsage(trustedDevice.id, metadata.ipAddress)
          .catch((error: Error) => {
            this.logger.error(
              `Failed to update trusted device usage: ${error.message}`,
              error.stack,
            );
          });
      }
    }

    if (isNewDevice && dto.rememberDevice) {
      response.deviceToken = await this.sessionsService.createTrustedDevice(user.id, metadata);
    }

    if (isNewDevice) {
      this.sendLoginNotification(user, metadata);
    }
  }

  private sendLoginNotification(user: User, metadata: RequestMetadata): void {
    this.mailService
      .sendLoginNotificationEmail(user, {
        timestamp: new Date(),
        device: metadata.device ?? 'Unknown',
        browser: metadata.browser ?? 'Unknown',
        location: 'Unknown',
        ipAddress: metadata.ipAddress ?? 'Unknown',
      })
      .catch((error: Error) => {
        this.logger.error(`Failed to send login notification email: ${error.message}`, error.stack);
      });
  }

  private async generateTokens(
    user: User,
    session: Session,
    hash: string,
  ): Promise<AuthResponseDto> {
    const accessPayload = {
      sub: user.id,
      sessionId: session.id,
    };

    const refreshPayload = {
      sessionId: session.id,
      hash,
    };

    const accessExpiresIn = ms(this.authConfig.API_JWT_EXPIRES_IN as ms.StringValue);
    const refreshExpiresIn = ms(this.authConfig.API_JWT_REFRESH_EXPIRES_IN as ms.StringValue);

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.authConfig.API_JWT_SECRET,
        expiresIn: Math.floor(accessExpiresIn / 1000),
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.authConfig.API_JWT_REFRESH_SECRET,
        expiresIn: Math.floor(refreshExpiresIn / 1000),
      }),
    ]);

    const response: AuthResponseDto = {
      accessToken,
      refreshToken,
      expiresIn: accessExpiresIn,
      user: plainToInstance(UserResponseDto, user, { excludeExtraneousValues: true }),
    };
    return response;
  }
}
