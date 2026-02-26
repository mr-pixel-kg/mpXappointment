import { BadRequestException, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('$2b$10$mockedhash'),
  compare: jest.fn().mockResolvedValue(false),
}));

import * as bcrypt from 'bcrypt';
import {
  createMockConfigService,
  createMockQueryBuilder,
  createMockRepository,
} from '../../test/mocks';
import type { MockQueryBuilder, MockRepository } from '../../test/mocks';
import { createMockUser, resetUserFactory } from '../../test/factories';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../mail/mail.service';
import { UsersService } from '../users/users.service';
import { TwoFactorBackupCode } from './entities/two-factor-backup-code.entity';
import { TwoFactorChallenge } from './entities/two-factor-challenge.entity';
import { TwoFactorConfig } from './entities/two-factor-config.entity';
import { TwoFactorMethod } from './enums/two-factor-method.enum';
import { TwoFactorService } from './two-factor.service';
import * as encryptionUtil from './utils/encryption.util';

describe('TwoFactorService', () => {
  let service: TwoFactorService;
  let configRepository: MockRepository<TwoFactorConfig>;
  let backupCodeRepository: MockRepository<TwoFactorBackupCode>;
  let challengeRepository: MockRepository<TwoFactorChallenge>;
  let mockUsersService: jest.Mocked<UsersService>;
  let mockMailService: jest.Mocked<MailService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockQueryBuilder: MockQueryBuilder<TwoFactorChallenge>;

  const userId = 'user-1';
  const mockConfig: Partial<TwoFactorConfig> = {
    id: 'config-1',
    method: TwoFactorMethod.TOTP,
    enabledAt: new Date(),
    user: { id: userId } as any,
  };

  beforeEach(async () => {
    resetUserFactory();

    configRepository = createMockRepository<TwoFactorConfig>();
    backupCodeRepository = createMockRepository<TwoFactorBackupCode>();
    challengeRepository = createMockRepository<TwoFactorChallenge>();
    mockQueryBuilder = createMockQueryBuilder<TwoFactorChallenge>();

    const mockManager = {
      findOne: jest.fn(),
      create: jest.fn().mockImplementation((_entity: any, data: any) => data),
      save: jest.fn().mockImplementation((data: any) => Promise.resolve({ id: 'new-id', ...data })),
      remove: jest.fn().mockResolvedValue(undefined),
    };

    (configRepository.manager as any) = {
      transaction: jest.fn((cb: any) => cb(mockManager)),
    };

    mockUsersService = {
      findById: jest.fn().mockResolvedValue(createMockUser({ id: userId })),
      validateCredentialsById: jest.fn(),
      updateTwoFactorEnabled: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<UsersService>;

    mockMailService = {
      sendTwoFactorOtpEmail: jest.fn().mockResolvedValue(undefined),
      sendTwoFactorSetupEmail: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<MailService>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TwoFactorService,
        { provide: getRepositoryToken(TwoFactorConfig), useValue: configRepository },
        { provide: getRepositoryToken(TwoFactorBackupCode), useValue: backupCodeRepository },
        { provide: getRepositoryToken(TwoFactorChallenge), useValue: challengeRepository },
        { provide: ConfigService, useValue: createMockConfigService() },
        { provide: UsersService, useValue: mockUsersService },
        { provide: MailService, useValue: mockMailService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<TwoFactorService>(TwoFactorService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getConfig', () => {
    it('should return config when it exists', async () => {
      configRepository.findOne!.mockResolvedValue(mockConfig);

      const result = await service.getConfig(userId);

      expect(result).toBe(mockConfig);
      expect(configRepository.findOne).toHaveBeenCalledWith({
        where: { user: { id: userId } },
      });
    });

    it('should return null when no config exists', async () => {
      configRepository.findOne!.mockResolvedValue(null);

      const result = await service.getConfig(userId);

      expect(result).toBeNull();
    });
  });

  describe('setupTotp', () => {
    it('should return URI and setup token when no config exists', async () => {
      configRepository.findOne!.mockResolvedValue(null);

      const result = await service.setupTotp(userId);

      expect(result).toHaveProperty('uri');
      expect(result).toHaveProperty('setupToken');
      expect(result.uri).toContain('otpauth://totp/');
      expect(typeof result.setupToken).toBe('string');
    });

    it('should throw BadRequestException when 2FA already enabled', async () => {
      configRepository.findOne!.mockResolvedValue(mockConfig);

      await expect(service.setupTotp(userId)).rejects.toThrow(BadRequestException);
    });

    it('should log audit event on setup', async () => {
      configRepository.findOne!.mockResolvedValue(null);

      await service.setupTotp(userId);

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: userId,
          eventType: expect.stringContaining('setup_initiated'),
        }),
      );
    });
  });

  describe('verifyTotpSetup', () => {
    it('should throw UnauthorizedException for invalid setup token', async () => {
      await expect(service.verifyTotpSetup(userId, 'invalid-token', '123456')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException for expired setup token', async () => {
      const expiredPayload = { userId, totpSecret: 'JBSWY3DPEHPK3PXP', exp: Date.now() - 1000 };
      const token = encryptionUtil.encryptToken(
        expiredPayload,
        'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      );

      await expect(service.verifyTotpSetup(userId, token, '123456')).rejects.toThrow(
        new UnauthorizedException('Setup token has expired'),
      );
    });

    it('should throw UnauthorizedException for wrong user ID in token', async () => {
      const wrongUserPayload = {
        userId: 'other-user',
        totpSecret: 'JBSWY3DPEHPK3PXP',
        exp: Date.now() + 600000,
      };
      const token = encryptionUtil.encryptToken(
        wrongUserPayload,
        'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      );

      await expect(service.verifyTotpSetup(userId, token, '123456')).rejects.toThrow(
        new UnauthorizedException('Invalid setup token'),
      );
    });

    it('should throw BadRequestException if config already exists during transaction', async () => {
      configRepository.findOne!.mockResolvedValue(null);

      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockConfig),
        create: jest.fn(),
        save: jest.fn(),
        remove: jest.fn(),
      };
      (configRepository.manager as any).transaction = jest.fn((cb: any) => cb(mockManager));

      jest.spyOn(encryptionUtil, 'decryptToken').mockReturnValue({
        userId,
        totpSecret: 'JBSWY3DPEHPK3PXP',
        exp: Date.now() + 600000,
      });

      const OTPAuth = jest.requireActual('otpauth');
      jest.spyOn(OTPAuth.TOTP.prototype, 'validate').mockReturnValue(0);

      await expect(service.verifyTotpSetup(userId, 'any-token', '123456')).rejects.toThrow(
        BadRequestException,
      );

      jest.restoreAllMocks();
    });
  });

  describe('setupEmail', () => {
    it('should return setup token and send email', async () => {
      configRepository.findOne!.mockResolvedValue(null);

      const result = await service.setupEmail(userId);

      expect(result).toHaveProperty('setupToken');
      expect(typeof result.setupToken).toBe('string');
      expect(mockMailService.sendTwoFactorSetupEmail).toHaveBeenCalledWith(
        expect.objectContaining({ id: userId }),
        expect.any(String),
      );
    });

    it('should throw BadRequestException when 2FA already enabled', async () => {
      configRepository.findOne!.mockResolvedValue(mockConfig);

      await expect(service.setupEmail(userId)).rejects.toThrow(BadRequestException);
    });
  });

  describe('verifyEmailSetup', () => {
    it('should throw UnauthorizedException for invalid code', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false);

      const payload = {
        userId,
        otpHash: '$2b$10$mockedhash',
        exp: Date.now() + 600000,
      };
      const token = encryptionUtil.encryptToken(
        payload,
        'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      );

      await expect(service.verifyEmailSetup(userId, token, '000000')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should create config and backup codes on valid code', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(true);

      const mockManager = {
        findOne: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation((_e: any, data: any) => data),
        save: jest
          .fn()
          .mockImplementation((data: any) => Promise.resolve({ id: 'new-config', ...data })),
        remove: jest.fn(),
      };
      (configRepository.manager as any).transaction = jest.fn((cb: any) => cb(mockManager));

      const payload = {
        userId,
        otpHash: '$2b$10$mockedhash',
        exp: Date.now() + 600000,
      };
      const token = encryptionUtil.encryptToken(
        payload,
        'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      );

      const codes = await service.verifyEmailSetup(userId, token, '123456');

      expect(codes).toHaveLength(8);
      expect(mockUsersService.updateTwoFactorEnabled).toHaveBeenCalledWith(userId, true);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: expect.stringContaining('setup_completed'),
        }),
      );
    });
  });

  describe('disable', () => {
    it('should throw UnauthorizedException for invalid password', async () => {
      mockUsersService.validateCredentialsById.mockResolvedValue(null as any);

      await expect(service.disable(userId, 'wrong')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException when 2FA not enabled', async () => {
      mockUsersService.validateCredentialsById.mockResolvedValue(createMockUser({ id: userId }));
      configRepository.findOne!.mockResolvedValue(null);

      await expect(service.disable(userId, 'password')).rejects.toThrow(BadRequestException);
    });

    it('should remove config and update user in transaction', async () => {
      mockUsersService.validateCredentialsById.mockResolvedValue(createMockUser({ id: userId }));
      configRepository.findOne!.mockResolvedValue(mockConfig);

      const mockManager = {
        remove: jest.fn().mockResolvedValue(undefined),
      };
      (configRepository.manager as any).transaction = jest.fn((cb: any) => cb(mockManager));

      await service.disable(userId, 'password');

      expect(mockManager.remove).toHaveBeenCalledWith(mockConfig);
      expect(mockUsersService.updateTwoFactorEnabled).toHaveBeenCalledWith(userId, false);
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: expect.stringContaining('disabled'),
        }),
      );
    });
  });

  describe('getStatus', () => {
    it('should return disabled status when no config', async () => {
      configRepository.findOne!.mockResolvedValue(null);

      const result = await service.getStatus(userId);

      expect(result).toEqual({ enabled: false, backupCodesRemaining: 0 });
    });

    it('should return enabled status with backup code count', async () => {
      configRepository.findOne!.mockResolvedValue(mockConfig);
      backupCodeRepository.count!.mockResolvedValue(6);

      const result = await service.getStatus(userId);

      expect(result).toEqual({
        enabled: true,
        method: TwoFactorMethod.TOTP,
        enabledAt: mockConfig.enabledAt,
        backupCodesRemaining: 6,
      });
    });
  });

  describe('regenerateBackupCodes', () => {
    it('should throw UnauthorizedException for invalid password', async () => {
      mockUsersService.validateCredentialsById.mockResolvedValue(null as any);

      await expect(service.regenerateBackupCodes(userId, 'wrong')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw BadRequestException when 2FA not enabled', async () => {
      mockUsersService.validateCredentialsById.mockResolvedValue(createMockUser({ id: userId }));
      configRepository.findOne!.mockResolvedValue(null);

      await expect(service.regenerateBackupCodes(userId, 'password')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should delete old codes and generate new ones', async () => {
      mockUsersService.validateCredentialsById.mockResolvedValue(createMockUser({ id: userId }));
      configRepository.findOne!.mockResolvedValue(mockConfig);
      backupCodeRepository.create!.mockImplementation((data: any) => data);
      backupCodeRepository.save!.mockResolvedValue([]);

      const codes = await service.regenerateBackupCodes(userId, 'password');

      expect(codes).toHaveLength(8);
      expect(backupCodeRepository.delete).toHaveBeenCalledWith({
        twoFactorConfig: { id: mockConfig.id },
      });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: expect.stringContaining('backup_codes_regenerated'),
        }),
      );
    });
  });

  describe('createChallenge', () => {
    const mockUser = { id: userId, email: 'test@example.com' } as any;
    const mockMetadata = {
      ipAddress: '127.0.0.1',
      userAgent: 'Test',
      device: 'Desktop',
      browser: 'Chrome',
      os: 'macOS',
    };

    it('should throw BadRequestException when 2FA not enabled', async () => {
      configRepository.findOne!.mockResolvedValue(null);

      await expect(service.createChallenge(mockUser, false, mockMetadata)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should delete existing challenges and create new one', async () => {
      configRepository.findOne!.mockResolvedValue(mockConfig);
      challengeRepository.delete!.mockResolvedValue({ affected: 1 });
      challengeRepository.create!.mockImplementation((data: any) => ({
        id: 'challenge-1',
        ...data,
      }));
      challengeRepository.save!.mockResolvedValue({ id: 'challenge-1' });

      const result = await service.createChallenge(mockUser, true, mockMetadata);

      expect(result).toHaveProperty('challengeToken');
      expect(result).toHaveProperty('method', TwoFactorMethod.TOTP);
      expect(challengeRepository.delete).toHaveBeenCalledWith({ user: { id: userId } });
      expect(challengeRepository.save).toHaveBeenCalled();
    });

    it('should send email OTP for EMAIL method', async () => {
      const emailConfig = { ...mockConfig, method: TwoFactorMethod.EMAIL };
      configRepository.findOne!.mockResolvedValue(emailConfig);
      challengeRepository.delete!.mockResolvedValue({ affected: 0 });
      challengeRepository.create!.mockImplementation((data: any) => ({
        id: 'challenge-1',
        ...data,
      }));
      challengeRepository.save!.mockResolvedValue({ id: 'challenge-1' });

      const result = await service.createChallenge(mockUser, false, mockMetadata);

      expect(result.method).toBe(TwoFactorMethod.EMAIL);
      expect(mockMailService.sendTwoFactorOtpEmail).toHaveBeenCalledWith(
        mockUser,
        expect.any(String),
      );
    });

    it('should store hashed token, not raw token', async () => {
      configRepository.findOne!.mockResolvedValue(mockConfig);
      challengeRepository.delete!.mockResolvedValue({ affected: 0 });
      challengeRepository.create!.mockImplementation((data: any) => ({
        id: 'challenge-1',
        ...data,
      }));
      challengeRepository.save!.mockResolvedValue({ id: 'challenge-1' });

      const result = await service.createChallenge(mockUser, false, mockMetadata);

      const createCall = challengeRepository.create!.mock.calls[0][0];
      expect(createCall.token).not.toBe(result.challengeToken);
      expect(createCall.token).toHaveLength(64);
    });
  });

  describe('verifyChallenge', () => {
    const mockChallenge = {
      id: 'challenge-1',
      user: { id: userId },
      token: 'hashed-token',
      method: TwoFactorMethod.TOTP,
      failedAttempts: 0,
      expiresAt: new Date(Date.now() + 300000),
      emailOtpHash: null,
      emailOtpExpiresAt: null,
      rememberDevice: false,
      metadata: {},
    };

    beforeEach(() => {
      challengeRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
    });

    it('should throw UnauthorizedException when challenge not found', async () => {
      mockQueryBuilder.getOne!.mockResolvedValue(null);

      await expect(service.verifyChallenge('bad-token', '123456', 'totp')).rejects.toThrow(
        new UnauthorizedException('Invalid or expired challenge'),
      );
    });

    it('should throw UnauthorizedException when challenge expired', async () => {
      mockQueryBuilder.getOne!.mockResolvedValue({
        ...mockChallenge,
        expiresAt: new Date(Date.now() - 1000),
      });

      await expect(service.verifyChallenge('token', '123456', 'totp')).rejects.toThrow(
        new UnauthorizedException('Invalid or expired challenge'),
      );
    });

    it('should throw UnauthorizedException when max attempts reached', async () => {
      mockQueryBuilder.getOne!.mockResolvedValue({
        ...mockChallenge,
        failedAttempts: 5,
      });

      await expect(service.verifyChallenge('token', '123456', 'totp')).rejects.toThrow(
        new UnauthorizedException('Too many failed attempts. Please login again.'),
      );
    });

    it('should throw UnauthorizedException for method mismatch', async () => {
      mockQueryBuilder.getOne!.mockResolvedValue({ ...mockChallenge });

      await expect(service.verifyChallenge('token', '123456', 'email')).rejects.toThrow(
        new UnauthorizedException('Invalid verification method for this challenge'),
      );
    });

    it('should allow backup method regardless of challenge method', async () => {
      mockQueryBuilder.getOne!.mockResolvedValue({ ...mockChallenge });
      configRepository.findOne!.mockResolvedValue(null);

      await expect(service.verifyChallenge('token', 'ABCD1234', 'backup')).rejects.toThrow(
        new UnauthorizedException('Invalid verification code'),
      );

      expect(challengeRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ failedAttempts: 1 }),
      );
    });

    it('should increment failedAttempts on invalid code', async () => {
      mockQueryBuilder.getOne!.mockResolvedValue({ ...mockChallenge });
      configRepository.findOne!.mockResolvedValue(mockConfig);

      const configQb = createMockQueryBuilder<TwoFactorConfig>();
      configQb.getOne!.mockResolvedValue({
        ...mockConfig,
        totpEncryptedSecret: 'enc',
        totpSecretIv: 'iv',
        totpSecretTag: 'tag',
      });
      configRepository.createQueryBuilder!.mockReturnValue(configQb as never);

      jest.spyOn(encryptionUtil, 'decrypt').mockReturnValue('JBSWY3DPEHPK3PXP');

      await expect(service.verifyChallenge('token', '000000', 'totp')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(challengeRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ failedAttempts: 1 }),
      );
    });

    it('should delete challenge on successful EMAIL verification', async () => {
      const emailChallenge = {
        ...mockChallenge,
        method: TwoFactorMethod.EMAIL,
        emailOtpHash: '$2b$10$mockedhash',
        emailOtpExpiresAt: new Date(Date.now() + 600000),
      };
      mockQueryBuilder.getOne!.mockResolvedValue(emailChallenge);
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(true);

      const result = await service.verifyChallenge('token', '123456', 'email');

      expect(challengeRepository.remove).toHaveBeenCalledWith(emailChallenge);
      expect(result.id).toBe('challenge-1');
    });

    it('should throw when email OTP has expired', async () => {
      const emailChallenge = {
        ...mockChallenge,
        method: TwoFactorMethod.EMAIL,
        emailOtpHash: '$2b$10$mockedhash',
        emailOtpExpiresAt: new Date(Date.now() - 1000),
      };
      mockQueryBuilder.getOne!.mockResolvedValue(emailChallenge);

      await expect(service.verifyChallenge('token', '123456', 'email')).rejects.toThrow(
        new UnauthorizedException('Email verification code has expired'),
      );
    });

    it('should verify backup code and delete challenge', async () => {
      mockQueryBuilder.getOne!.mockResolvedValue({ ...mockChallenge });
      configRepository.findOne!.mockResolvedValue(mockConfig);
      backupCodeRepository.find!.mockResolvedValue([
        { id: 'bc-1', codeHash: '$2b$10$hash1', usedAt: null },
      ]);
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(true);
      backupCodeRepository.save!.mockResolvedValue({});

      const result = await service.verifyChallenge('token', 'ABCD1234', 'backup');

      expect(challengeRepository.remove).toHaveBeenCalled();
      expect(result.id).toBe('challenge-1');
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: expect.stringContaining('backup_code_used'),
        }),
      );
    });
  });
});
