import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

import { createMockConfigService } from '../../test/mocks';
import { createMockSession, resetSessionFactory } from '../../test/factories';
import {
  createAdminUser,
  createMockUser,
  createUnverifiedUser,
  resetUserFactory,
} from '../../test/factories';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../mail/mail.service';
import { SessionsService } from '../sessions/sessions.service';
import { TwoFactorService } from '../two-factor/two-factor.service';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let mockUsersService: jest.Mocked<UsersService>;
  let mockSessionsService: jest.Mocked<SessionsService>;
  let mockJwtService: jest.Mocked<JwtService>;
  let mockMailService: jest.Mocked<MailService>;
  let mockAuditService: jest.Mocked<AuditService>;

  const mockMetadata = {
    ipAddress: '127.0.0.1',
    userAgent: 'Test Agent',
    device: 'Desktop',
    browser: 'Chrome',
    os: 'macOS',
  };

  beforeEach(async () => {
    resetUserFactory();
    resetSessionFactory();

    mockUsersService = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      findById: jest.fn(),
      validateCredentials: jest.fn(),
      generateVerificationToken: jest.fn(),
      verifyEmail: jest.fn(),
      generatePasswordResetToken: jest.fn(),
      resetPassword: jest.fn(),
    } as unknown as jest.Mocked<UsersService>;

    mockSessionsService = {
      create: jest.fn(),
      findByIdWithUser: jest.fn(),
      findValidSession: jest.fn(),
      findImpersonationContext: jest.fn(),
      createImpersonation: jest.fn(),
      updateHash: jest.fn(),
      invalidate: jest.fn(),
      invalidateAllUserSessions: jest.fn(),
      invalidateAllExcept: jest.fn(),
      findTrustedDevice: jest.fn().mockResolvedValue(null),
      createTrustedDevice: jest.fn().mockResolvedValue('new-device-token'),
      updateTrustedDeviceUsage: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<SessionsService>;

    mockJwtService = {
      signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
    } as unknown as jest.Mocked<JwtService>;

    mockMailService = {
      sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
      sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
      sendLoginNotificationEmail: jest.fn().mockResolvedValue(undefined),
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<MailService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: SessionsService, useValue: mockSessionsService },
        {
          provide: TwoFactorService,
          useValue: {
            getConfig: jest.fn().mockResolvedValue(null),
            createChallenge: jest.fn(),
            verifyChallenge: jest.fn(),
          },
        },
        { provide: JwtService, useValue: mockJwtService },
        { provide: MailService, useValue: mockMailService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: ConfigService, useValue: createMockConfigService() },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerDto = {
      username: 'newuser',
      email: 'new@example.com',
      password: 'password123',
      firstName: 'New',
      lastName: 'User',
    };

    it('should register user and send verification email', async () => {
      const mockUser = createMockUser();
      mockUsersService.create.mockResolvedValue(mockUser);
      mockUsersService.generateVerificationToken.mockResolvedValue('verification-token');

      const result = await service.register(registerDto, mockMetadata);

      expect(mockUsersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: registerDto.email,
          username: registerDto.username,
          password: registerDto.password,
        }),
      );
      expect(mockUsersService.generateVerificationToken).toHaveBeenCalledWith(mockUser.id);
      expect(mockMailService.sendVerificationEmail).toHaveBeenCalledWith(
        mockUser,
        'verification-token',
      );
      expect(result.message).toContain('Registration successful');
    });

    it('should log audit on successful registration', async () => {
      const mockUser = createMockUser();
      mockUsersService.create.mockResolvedValue(mockUser);
      mockUsersService.generateVerificationToken.mockResolvedValue('token');

      await service.register(registerDto, mockMetadata);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: mockUser.id,
          actorType: ActorType.USER,
          eventType: EventTypes.USER.REGISTERED,
          resourceType: 'user',
          resourceId: mockUser.id,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should handle email sending failure gracefully', async () => {
      const mockUser = createMockUser();
      mockUsersService.create.mockResolvedValue(mockUser);
      mockUsersService.generateVerificationToken.mockResolvedValue('token');
      mockMailService.sendVerificationEmail.mockRejectedValue(new Error('SMTP error'));

      const result = await service.register(registerDto, mockMetadata);

      expect(result.message).toContain('Registration successful');
    });
  });

  describe('login', () => {
    const loginDto = { email: 'test@example.com', password: 'password123' };

    it('should return tokens for valid credentials', async () => {
      const mockUser = createMockUser({ emailVerifiedAt: new Date() });
      const mockSession = createMockSession({ user: mockUser });
      mockUsersService.validateCredentials.mockResolvedValue(mockUser);
      mockSessionsService.create.mockResolvedValue({
        session: mockSession,
        hash: 'session-hash',
      });

      const result = await service.login(loginDto, mockMetadata);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('expiresIn');
    });

    it('should log audit on successful login', async () => {
      const mockUser = createMockUser({ emailVerifiedAt: new Date() });
      const mockSession = createMockSession();
      mockUsersService.validateCredentials.mockResolvedValue(mockUser);
      mockSessionsService.create.mockResolvedValue({
        session: mockSession,
        hash: 'hash',
      });

      await service.login(loginDto, mockMetadata);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: mockUser.id,
          eventType: EventTypes.USER.LOGIN,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should throw UnauthorizedException for invalid credentials', async () => {
      mockUsersService.validateCredentials.mockResolvedValue(null);

      await expect(service.login(loginDto, mockMetadata)).rejects.toThrow(
        new UnauthorizedException('Invalid credentials'),
      );
    });

    it('should log audit on failed login', async () => {
      mockUsersService.validateCredentials.mockResolvedValue(null);

      await expect(service.login(loginDto, mockMetadata)).rejects.toThrow();

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.USER.LOGIN,
          status: AuditStatus.FAILURE,
          errorMessage: 'Invalid credentials',
        }),
      );
    });

    it('should throw UnauthorizedException for unverified email', async () => {
      const mockUser = createUnverifiedUser();
      mockUsersService.validateCredentials.mockResolvedValue(mockUser);

      await expect(service.login(loginDto, mockMetadata)).rejects.toThrow(
        new UnauthorizedException('Please verify your email before logging in'),
      );
    });

    it('should send login notification email for new device', async () => {
      const mockUser = createMockUser({ emailVerifiedAt: new Date() });
      const mockSession = createMockSession();
      mockUsersService.validateCredentials.mockResolvedValue(mockUser);
      mockSessionsService.create.mockResolvedValue({
        session: mockSession,
        hash: 'hash',
      });
      mockSessionsService.findTrustedDevice.mockResolvedValue(null);

      await service.login(loginDto, mockMetadata);

      expect(mockMailService.sendLoginNotificationEmail).toHaveBeenCalledWith(
        mockUser,
        expect.objectContaining({
          device: mockMetadata.device,
          browser: mockMetadata.browser,
          ipAddress: mockMetadata.ipAddress,
        }),
      );
    });

    it('should not send login notification email for recognized device', async () => {
      const mockUser = createMockUser({ emailVerifiedAt: new Date() });
      const mockSession = createMockSession();
      const mockTrustedDevice = { id: 'device-1', tokenHash: 'hash' };
      mockUsersService.validateCredentials.mockResolvedValue(mockUser);
      mockSessionsService.create.mockResolvedValue({
        session: mockSession,
        hash: 'hash',
      });
      mockSessionsService.findTrustedDevice.mockResolvedValue(mockTrustedDevice as never);

      const loginDtoWithToken = { ...loginDto, deviceToken: 'existing-token' };
      await service.login(loginDtoWithToken, mockMetadata);

      expect(mockSessionsService.updateTrustedDeviceUsage).toHaveBeenCalledWith(
        'device-1',
        mockMetadata.ipAddress,
      );
      expect(mockMailService.sendLoginNotificationEmail).not.toHaveBeenCalled();
      expect(mockSessionsService.createTrustedDevice).not.toHaveBeenCalled();
    });

    it('should return deviceToken for new device with rememberDevice', async () => {
      const mockUser = createMockUser({ emailVerifiedAt: new Date() });
      const mockSession = createMockSession();
      mockUsersService.validateCredentials.mockResolvedValue(mockUser);
      mockSessionsService.create.mockResolvedValue({
        session: mockSession,
        hash: 'hash',
      });
      mockSessionsService.findTrustedDevice.mockResolvedValue(null);
      mockSessionsService.createTrustedDevice.mockResolvedValue('new-device-token');

      const result = await service.login({ ...loginDto, rememberDevice: true }, mockMetadata);

      expect(result.deviceToken).toBe('new-device-token');
      expect(mockSessionsService.createTrustedDevice).toHaveBeenCalledWith(
        mockUser.id,
        mockMetadata,
      );
    });

    it('should not return deviceToken for recognized device', async () => {
      const mockUser = createMockUser({ emailVerifiedAt: new Date() });
      const mockSession = createMockSession();
      const mockTrustedDevice = { id: 'device-1', tokenHash: 'hash' };
      mockUsersService.validateCredentials.mockResolvedValue(mockUser);
      mockSessionsService.create.mockResolvedValue({
        session: mockSession,
        hash: 'hash',
      });
      mockSessionsService.findTrustedDevice.mockResolvedValue(mockTrustedDevice as never);

      const loginDtoWithToken = { ...loginDto, deviceToken: 'existing-token' };
      const result = await service.login(loginDtoWithToken, mockMetadata);

      expect(result.deviceToken).toBeUndefined();
    });
  });

  describe('refresh', () => {
    it('should return new tokens', async () => {
      const mockUser = createMockUser();
      const mockSession = createMockSession({ user: mockUser });
      mockSessionsService.findByIdWithUser.mockResolvedValue(mockSession);
      mockSessionsService.updateHash.mockResolvedValue('new-hash');

      const result = await service.refresh('user-1', 'session-1');

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(mockSessionsService.updateHash).toHaveBeenCalledWith('session-1');
    });

    it('should throw UnauthorizedException when session not found', async () => {
      mockSessionsService.findByIdWithUser.mockResolvedValue(null);

      await expect(service.refresh('user-1', 'invalid-session')).rejects.toThrow(
        new UnauthorizedException('Session not found'),
      );
    });

    it('should throw UnauthorizedException when session has no user', async () => {
      const mockSession = createMockSession({ userId: 'user-1' });
      (mockSession as unknown as { user: undefined }).user = undefined;
      mockSessionsService.findByIdWithUser.mockResolvedValue(mockSession);

      await expect(service.refresh('user-1', 'session-1')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should invalidate session and log audit', async () => {
      const mockSession = createMockSession({ userId: 'user-1' });
      mockSessionsService.findByIdWithUser.mockResolvedValue(mockSession);

      await service.logout('session-1');

      expect(mockSessionsService.invalidate).toHaveBeenCalledWith('session-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          eventType: EventTypes.USER.LOGOUT,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should also invalidate the impersonator session when logging out of an impersonation', async () => {
      mockSessionsService.findByIdWithUser.mockResolvedValue(
        createMockSession({ id: 'imp-session', impersonatorSessionId: 'admin-session' }),
      );

      await service.logout('imp-session');

      expect(mockSessionsService.invalidate).toHaveBeenCalledWith('imp-session');
      expect(mockSessionsService.invalidate).toHaveBeenCalledWith('admin-session');
    });

    it('should not throw when session not found', async () => {
      mockSessionsService.findByIdWithUser.mockResolvedValue(null);

      await expect(service.logout('invalid-session')).resolves.not.toThrow();
      expect(mockSessionsService.invalidate).not.toHaveBeenCalled();
    });
  });

  describe('impersonate', () => {
    const admin = () => createAdminUser({ id: 'admin-1' });
    const adminSession = () => createMockSession({ id: 'admin-session', user: admin() });

    it('should create an impersonation session and return tokens for the target user', async () => {
      const target = createMockUser({ id: 'target-1', email: 'target@example.com' });
      const impSession = createMockSession({
        id: 'imp-session',
        user: target,
        impersonatorSessionId: 'admin-session',
      });
      mockSessionsService.findValidSession.mockResolvedValue(adminSession());
      mockUsersService.findById.mockResolvedValue(target);
      mockSessionsService.createImpersonation.mockResolvedValue({
        session: impSession,
        hash: 'imp-hash',
      });

      const result = await service.impersonate(
        'admin-1',
        'admin-session',
        'target-1',
        mockMetadata,
      );

      expect(mockSessionsService.createImpersonation).toHaveBeenCalledWith(
        'target-1',
        'admin-session',
        mockMetadata,
      );
      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        { sub: 'target-1', sessionId: 'imp-session' },
        expect.anything(),
      );
      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        { sessionId: 'imp-session', hash: 'imp-hash' },
        expect.anything(),
      );
      expect(result.user?.id).toBe('target-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'admin-1',
          eventType: EventTypes.USER.IMPERSONATION_STARTED,
          resourceId: 'target-1',
        }),
      );
      expect(mockSessionsService.create).not.toHaveBeenCalled();
      expect(mockMailService.sendLoginNotificationEmail).not.toHaveBeenCalled();
    });

    it('should reject when the admin session is no longer valid', async () => {
      mockSessionsService.findValidSession.mockResolvedValue(null);

      await expect(
        service.impersonate('admin-1', 'admin-session', 'target-1', mockMetadata),
      ).rejects.toThrow(UnauthorizedException);
      expect(mockSessionsService.createImpersonation).not.toHaveBeenCalled();
    });

    it('should reject nested impersonation', async () => {
      mockSessionsService.findValidSession.mockResolvedValue(
        createMockSession({ id: 'imp-session', impersonatorSessionId: 'admin-session' }),
      );

      await expect(
        service.impersonate('admin-1', 'imp-session', 'target-1', mockMetadata),
      ).rejects.toThrow(BadRequestException);
      expect(mockSessionsService.createImpersonation).not.toHaveBeenCalled();
    });

    it('should reject impersonating yourself', async () => {
      mockSessionsService.findValidSession.mockResolvedValue(adminSession());

      await expect(
        service.impersonate('admin-1', 'admin-session', 'admin-1', mockMetadata),
      ).rejects.toThrow(BadRequestException);
      expect(mockSessionsService.createImpersonation).not.toHaveBeenCalled();
    });

    it('should reject impersonating another administrator', async () => {
      mockSessionsService.findValidSession.mockResolvedValue(adminSession());
      mockUsersService.findById.mockResolvedValue(createAdminUser({ id: 'admin-2' }));

      await expect(
        service.impersonate('admin-1', 'admin-session', 'admin-2', mockMetadata),
      ).rejects.toThrow(ForbiddenException);
      expect(mockSessionsService.createImpersonation).not.toHaveBeenCalled();
    });

    it('should reject missing or deleted users', async () => {
      mockSessionsService.findValidSession.mockResolvedValue(adminSession());
      mockUsersService.findById.mockRejectedValue(new NotFoundException('User not found'));

      await expect(
        service.impersonate('admin-1', 'admin-session', 'missing', mockMetadata),
      ).rejects.toThrow(NotFoundException);
      expect(mockSessionsService.createImpersonation).not.toHaveBeenCalled();
    });
  });

  describe('stopImpersonation', () => {
    const buildContext = () => {
      const admin = createAdminUser({ id: 'admin-1' });
      const target = createMockUser({ id: 'target-1' });
      const adminSession = createMockSession({ id: 'admin-session', user: admin });
      const impSession = createMockSession({
        id: 'imp-session',
        user: target,
        impersonatorSessionId: adminSession.id,
        impersonatorSession: adminSession,
      });
      return { admin, target, adminSession, impSession };
    };

    it('should end the impersonation and return rotated tokens for the admin session', async () => {
      const { adminSession, impSession } = buildContext();
      mockSessionsService.findImpersonationContext.mockResolvedValue(impSession);
      mockSessionsService.findValidSession.mockResolvedValue(adminSession);
      mockSessionsService.updateHash.mockResolvedValue('rotated-hash');

      const result = await service.stopImpersonation('imp-session');

      expect(mockSessionsService.invalidate).toHaveBeenCalledWith('imp-session');
      expect(mockSessionsService.updateHash).toHaveBeenCalledWith('admin-session');
      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        { sub: 'admin-1', sessionId: 'admin-session' },
        expect.anything(),
      );
      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        { sessionId: 'admin-session', hash: 'rotated-hash' },
        expect.anything(),
      );
      expect(result.user?.id).toBe('admin-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'admin-1',
          impersonatorId: null,
          eventType: EventTypes.USER.IMPERSONATION_STOPPED,
          resourceId: 'target-1',
        }),
      );
    });

    it('should reject when the session is not an impersonation', async () => {
      mockSessionsService.findImpersonationContext.mockResolvedValue(createMockSession());

      await expect(service.stopImpersonation('session-1')).rejects.toThrow(BadRequestException);
      expect(mockSessionsService.invalidate).not.toHaveBeenCalled();
    });

    it('should end the impersonation and reject when the admin session was revoked', async () => {
      const { impSession } = buildContext();
      mockSessionsService.findImpersonationContext.mockResolvedValue(impSession);
      mockSessionsService.findValidSession.mockResolvedValue(null);

      await expect(service.stopImpersonation('imp-session')).rejects.toThrow(UnauthorizedException);
      expect(mockSessionsService.invalidate).toHaveBeenCalledWith('imp-session');
      expect(mockSessionsService.updateHash).not.toHaveBeenCalled();
    });

    it('should reject without restoring when the impersonator lost admin rights', async () => {
      const { adminSession, impSession } = buildContext();
      adminSession.user = createMockUser({ id: 'admin-1' });
      mockSessionsService.findImpersonationContext.mockResolvedValue(impSession);
      mockSessionsService.findValidSession.mockResolvedValue(adminSession);

      await expect(service.stopImpersonation('imp-session')).rejects.toThrow(UnauthorizedException);
      expect(mockSessionsService.invalidate).toHaveBeenCalledWith('imp-session');
      expect(mockSessionsService.invalidate).not.toHaveBeenCalledWith('admin-session');
      expect(mockSessionsService.updateHash).not.toHaveBeenCalled();
    });
  });

  describe('getImpersonationStatus', () => {
    it('should report the impersonator for impersonation sessions', async () => {
      const admin = createAdminUser({ id: 'admin-1', email: 'admin@example.com' });
      const expiresAt = new Date(Date.now() + 1000);
      mockSessionsService.findImpersonationContext.mockResolvedValue(
        createMockSession({
          expiresAt,
          impersonatorSessionId: 'admin-session',
          impersonatorSession: createMockSession({ id: 'admin-session', user: admin }),
        }),
      );

      const result = await service.getImpersonationStatus('imp-session');

      expect(result).toEqual({
        active: true,
        impersonator: expect.objectContaining({ id: 'admin-1', email: 'admin@example.com' }),
        expiresAt,
      });
    });

    it('should report inactive for regular sessions', async () => {
      mockSessionsService.findImpersonationContext.mockResolvedValue(createMockSession());

      const result = await service.getImpersonationStatus('session-1');

      expect(result).toEqual({ active: false, impersonator: null, expiresAt: null });
    });
  });

  describe('logoutAll', () => {
    it('should invalidate all sessions except current', async () => {
      await service.logoutAll('user-1', 'current-session');

      expect(mockSessionsService.invalidateAllExcept).toHaveBeenCalledWith(
        'user-1',
        'current-session',
      );
      expect(mockSessionsService.invalidateAllUserSessions).not.toHaveBeenCalled();
    });

    it('should invalidate all sessions when no current session', async () => {
      await service.logoutAll('user-1');

      expect(mockSessionsService.invalidateAllUserSessions).toHaveBeenCalledWith('user-1');
    });

    it('should log audit on logout all', async () => {
      await service.logoutAll('user-1', 'current-session');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          eventType: EventTypes.USER.LOGOUT,
          metadata: expect.objectContaining({ logoutAll: true }),
        }),
      );
    });
  });

  describe('verifyEmail', () => {
    it('should verify email and send welcome email', async () => {
      const mockUser = createMockUser();
      mockUsersService.verifyEmail.mockResolvedValue(mockUser);

      const result = await service.verifyEmail({ token: 'valid-token' });

      expect(mockUsersService.verifyEmail).toHaveBeenCalledWith('valid-token');
      expect(mockMailService.sendWelcomeEmail).toHaveBeenCalledWith(mockUser);
      expect(result.message).toContain('Email verified successfully');
    });

    it('should log audit on email verification', async () => {
      const mockUser = createMockUser();
      mockUsersService.verifyEmail.mockResolvedValue(mockUser);

      await service.verifyEmail({ token: 'valid-token' });

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: mockUser.id,
          eventType: EventTypes.USER.EMAIL_VERIFIED,
          status: AuditStatus.SUCCESS,
        }),
      );
    });

    it('should handle welcome email failure gracefully', async () => {
      const mockUser = createMockUser();
      mockUsersService.verifyEmail.mockResolvedValue(mockUser);
      mockMailService.sendWelcomeEmail.mockRejectedValue(new Error('error'));

      const result = await service.verifyEmail({ token: 'token' });

      expect(result.message).toContain('Email verified');
    });
  });

  describe('resendVerification', () => {
    it('should resend verification email', async () => {
      const mockUser = createUnverifiedUser();
      mockUsersService.findByEmail.mockResolvedValue(mockUser);
      mockUsersService.generateVerificationToken.mockResolvedValue('new-token');

      const result = await service.resendVerification({
        email: 'test@example.com',
      });

      expect(mockUsersService.generateVerificationToken).toHaveBeenCalledWith(mockUser.id);
      expect(mockMailService.sendVerificationEmail).toHaveBeenCalledWith(mockUser, 'new-token');
      expect(result.message).toContain('verification email has been sent');
    });

    it('should return generic message for non-existent user', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);

      const result = await service.resendVerification({
        email: 'notfound@example.com',
      });

      expect(mockMailService.sendVerificationEmail).not.toHaveBeenCalled();
      expect(result.message).toContain('If an account exists');
    });

    it('should return message when email already verified', async () => {
      const mockUser = createMockUser({ emailVerifiedAt: new Date() });
      mockUsersService.findByEmail.mockResolvedValue(mockUser);

      const result = await service.resendVerification({
        email: 'test@example.com',
      });

      expect(mockUsersService.generateVerificationToken).not.toHaveBeenCalled();
      expect(result.message).toContain('already verified');
    });

    it('should not log audit on resend (fire-and-forget email only)', async () => {
      const mockUser = createUnverifiedUser();
      mockUsersService.findByEmail.mockResolvedValue(mockUser);
      mockUsersService.generateVerificationToken.mockResolvedValue('new-token');

      await service.resendVerification({ email: 'test@example.com' });

      expect(mockAuditService.log).not.toHaveBeenCalled();
    });
  });

  describe('forgotPassword', () => {
    it('should send password reset email', async () => {
      const mockUser = createMockUser();
      mockUsersService.generatePasswordResetToken.mockResolvedValue('reset-token');
      mockUsersService.findByEmail.mockResolvedValue(mockUser);

      const result = await service.forgotPassword({ email: 'test@example.com' });

      expect(mockMailService.sendPasswordResetEmail).toHaveBeenCalledWith(mockUser, 'reset-token');
      expect(result.message).toContain('password reset link');
    });

    it('should return generic message for non-existent user', async () => {
      mockUsersService.generatePasswordResetToken.mockResolvedValue(null);

      const result = await service.forgotPassword({
        email: 'notfound@example.com',
      });

      expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();
      expect(result.message).toContain('If an account exists');
    });

    it('should handle password reset email failure gracefully', async () => {
      const mockUser = createMockUser();
      mockUsersService.generatePasswordResetToken.mockResolvedValue('reset-token');
      mockUsersService.findByEmail.mockResolvedValue(mockUser);
      mockMailService.sendPasswordResetEmail.mockRejectedValue(new Error('SMTP error'));

      const result = await service.forgotPassword({ email: 'test@example.com' });

      expect(result.message).toContain('password reset link');
    });
  });

  describe('resetPassword', () => {
    it('should reset password and invalidate sessions', async () => {
      const mockUser = createMockUser();
      mockUsersService.resetPassword.mockResolvedValue(mockUser);

      const result = await service.resetPassword({
        token: 'valid-token',
        newPassword: 'newpassword123',
      });

      expect(mockUsersService.resetPassword).toHaveBeenCalledWith('valid-token', 'newpassword123');
      expect(mockSessionsService.invalidateAllUserSessions).toHaveBeenCalledWith(mockUser.id);
      expect(result.message).toContain('Password reset successfully');
    });

    it('should log audit on password reset', async () => {
      const mockUser = createMockUser();
      mockUsersService.resetPassword.mockResolvedValue(mockUser);

      await service.resetPassword({
        token: 'token',
        newPassword: 'newpass',
      });

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: mockUser.id,
          eventType: EventTypes.USER.PASSWORD_RESET,
          status: AuditStatus.SUCCESS,
        }),
      );
    });
  });

  describe('generateTokens (private method via login)', () => {
    it('should generate access and refresh tokens with correct payloads', async () => {
      const mockUser = createMockUser({ emailVerifiedAt: new Date() });
      const mockSession = createMockSession({ id: 'session-123' });
      mockUsersService.validateCredentials.mockResolvedValue(mockUser);
      mockSessionsService.create.mockResolvedValue({
        session: mockSession,
        hash: 'session-hash',
      });

      await service.login({ email: 'test@example.com', password: 'pass' }, mockMetadata);

      expect(mockJwtService.signAsync).toHaveBeenCalledTimes(2);

      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        { sub: mockUser.id, sessionId: 'session-123' },
        expect.objectContaining({
          secret: 'test-jwt-secret',
        }),
      );

      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        { sessionId: 'session-123', hash: 'session-hash' },
        expect.objectContaining({
          secret: 'test-refresh-secret',
        }),
      );
    });
  });
});
