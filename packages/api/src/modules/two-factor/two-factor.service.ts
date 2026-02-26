import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import ms from 'ms';
import * as OTPAuth from 'otpauth';
import type { EntityManager } from 'typeorm';
import { IsNull, Repository } from 'typeorm';

import { AuthConfig } from '../../config/auth.config';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../mail/mail.service';
import { RequestMetadata } from '../sessions/interfaces/request-metadata.interface';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { TwoFactorBackupCode } from './entities/two-factor-backup-code.entity';
import { TwoFactorChallenge } from './entities/two-factor-challenge.entity';
import { TwoFactorConfig } from './entities/two-factor-config.entity';
import { TwoFactorMethod } from './enums/two-factor-method.enum';
import { decrypt, encrypt, encryptToken, decryptToken } from './utils/encryption.util';

const BACKUP_CODE_COUNT = 8;
const BACKUP_CODE_LENGTH = 8;
const BCRYPT_ROUNDS_BACKUP = 10;
const MAX_FAILED_ATTEMPTS = 5;
const OTP_DIGITS = 6;
const TOTP_PERIOD = 30;
const TOTP_WINDOW = 1;

interface TotpSetupPayload {
  userId: string;
  totpSecret: string;
  exp: number;
}

interface EmailSetupPayload {
  userId: string;
  otpHash: string;
  exp: number;
}

@Injectable()
export class TwoFactorService {
  private readonly logger = new Logger(TwoFactorService.name);
  private readonly authConfig: AuthConfig;

  constructor(
    @InjectRepository(TwoFactorConfig)
    private readonly configRepository: Repository<TwoFactorConfig>,
    @InjectRepository(TwoFactorBackupCode)
    private readonly backupCodeRepository: Repository<TwoFactorBackupCode>,
    @InjectRepository(TwoFactorChallenge)
    private readonly challengeRepository: Repository<TwoFactorChallenge>,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly auditService: AuditService,
  ) {
    this.authConfig = this.configService.getOrThrow<AuthConfig>('auth');
  }

  private getEncryptionKey(): string {
    return this.authConfig.API_2FA_ENCRYPTION_KEY;
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  async getConfig(userId: string): Promise<TwoFactorConfig | null> {
    return this.configRepository.findOne({
      where: { user: { id: userId } },
    });
  }

  private async getConfigWithSecret(userId: string): Promise<TwoFactorConfig | null> {
    return this.configRepository
      .createQueryBuilder('config')
      .addSelect('config.totpEncryptedSecret')
      .addSelect('config.totpSecretIv')
      .addSelect('config.totpSecretTag')
      .where('config.userId = :userId', { userId })
      .getOne();
  }

  async setupTotp(userId: string): Promise<{ uri: string; setupToken: string }> {
    const existing = await this.getConfig(userId);
    if (existing) {
      throw new BadRequestException('Two-factor authentication is already enabled');
    }

    const user = await this.usersService.findById(userId);

    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer: this.authConfig.API_2FA_APP_NAME,
      label: user.email,
      algorithm: 'SHA1',
      digits: OTP_DIGITS,
      period: TOTP_PERIOD,
      secret,
    });

    const setupExpiresIn = ms(this.authConfig.API_2FA_EMAIL_OTP_EXPIRES_IN as ms.StringValue);
    const payload: TotpSetupPayload = {
      userId,
      totpSecret: secret.base32,
      exp: Date.now() + setupExpiresIn,
    };

    const setupToken = encryptToken(payload, this.getEncryptionKey());

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.TWO_FACTOR.SETUP_INITIATED,
      resourceType: 'two_factor',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
      metadata: { method: TwoFactorMethod.TOTP },
    });

    return { uri: totp.toString(), setupToken };
  }

  async verifyTotpSetup(userId: string, setupToken: string, code: string): Promise<string[]> {
    const payload = this.decryptSetupToken<TotpSetupPayload>(setupToken, userId);

    const totp = new OTPAuth.TOTP({
      issuer: this.authConfig.API_2FA_APP_NAME,
      algorithm: 'SHA1',
      digits: OTP_DIGITS,
      period: TOTP_PERIOD,
      secret: OTPAuth.Secret.fromBase32(payload.totpSecret),
    });

    const delta = totp.validate({ token: code, window: TOTP_WINDOW });
    if (delta === null) {
      throw new UnauthorizedException('Invalid TOTP code');
    }

    const encryptionKey = this.getEncryptionKey();
    const { ciphertext, iv, tag } = encrypt(payload.totpSecret, encryptionKey);

    const backupCodes = await this.configRepository.manager.transaction(async (manager) => {
      const existing = await manager.findOne(TwoFactorConfig, {
        where: { user: { id: userId } },
      });
      if (existing) {
        throw new BadRequestException('Two-factor authentication is already enabled');
      }

      const config = manager.create(TwoFactorConfig, {
        user: { id: userId } as User,
        method: TwoFactorMethod.TOTP,
        totpEncryptedSecret: ciphertext,
        totpSecretIv: iv,
        totpSecretTag: tag,
        enabledAt: new Date(),
      });
      const savedConfig = await manager.save(config);
      const codes = await this.generateBackupCodesInTransaction(manager, savedConfig);
      await this.usersService.updateTwoFactorEnabled(userId, true);
      return codes;
    });

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.TWO_FACTOR.SETUP_COMPLETED,
      resourceType: 'two_factor',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
      metadata: { method: TwoFactorMethod.TOTP },
    });

    return backupCodes;
  }

  async setupEmail(userId: string): Promise<{ setupToken: string }> {
    const existing = await this.getConfig(userId);
    if (existing) {
      throw new BadRequestException('Two-factor authentication is already enabled');
    }

    const user = await this.usersService.findById(userId);

    const otpCode = this.generateOtpCode();
    const otpHash = await bcrypt.hash(otpCode, BCRYPT_ROUNDS_BACKUP);
    const setupExpiresIn = ms(this.authConfig.API_2FA_EMAIL_OTP_EXPIRES_IN as ms.StringValue);

    const payload: EmailSetupPayload = {
      userId,
      otpHash,
      exp: Date.now() + setupExpiresIn,
    };

    const setupToken = encryptToken(payload, this.getEncryptionKey());

    this.mailService.sendTwoFactorSetupEmail(user, otpCode).catch((error: Error) => {
      this.logger.error(`Failed to send 2FA setup email: ${error.message}`, error.stack);
    });

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.TWO_FACTOR.SETUP_INITIATED,
      resourceType: 'two_factor',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
      metadata: { method: TwoFactorMethod.EMAIL },
    });

    return { setupToken };
  }

  async verifyEmailSetup(userId: string, setupToken: string, code: string): Promise<string[]> {
    const payload = this.decryptSetupToken<EmailSetupPayload>(setupToken, userId);

    const isValid = await bcrypt.compare(code, payload.otpHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid verification code');
    }

    const backupCodes = await this.configRepository.manager.transaction(async (manager) => {
      const existing = await manager.findOne(TwoFactorConfig, {
        where: { user: { id: userId } },
      });
      if (existing) {
        throw new BadRequestException('Two-factor authentication is already enabled');
      }

      const config = manager.create(TwoFactorConfig, {
        user: { id: userId } as User,
        method: TwoFactorMethod.EMAIL,
        enabledAt: new Date(),
      });
      const savedConfig = await manager.save(config);
      const codes = await this.generateBackupCodesInTransaction(manager, savedConfig);
      await this.usersService.updateTwoFactorEnabled(userId, true);
      return codes;
    });

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.TWO_FACTOR.SETUP_COMPLETED,
      resourceType: 'two_factor',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
      metadata: { method: TwoFactorMethod.EMAIL },
    });

    return backupCodes;
  }

  async disable(userId: string, password: string): Promise<void> {
    const user = await this.usersService.validateCredentialsById(userId, password);
    if (!user) {
      throw new UnauthorizedException('Invalid password');
    }

    const config = await this.getConfig(userId);
    if (!config) {
      throw new BadRequestException('Two-factor authentication is not enabled');
    }

    await this.configRepository.manager.transaction(async (manager) => {
      await manager.remove(config);
      await this.usersService.updateTwoFactorEnabled(userId, false);
    });

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.TWO_FACTOR.DISABLED,
      resourceType: 'two_factor',
      resourceId: config.id,
      status: AuditStatus.SUCCESS,
      metadata: { method: config.method },
    });
  }

  async getStatus(userId: string): Promise<{
    enabled: boolean;
    method?: TwoFactorMethod;
    enabledAt?: Date;
    backupCodesRemaining: number;
  }> {
    const config = await this.getConfig(userId);
    if (!config) {
      return { enabled: false, backupCodesRemaining: 0 };
    }

    const remaining = await this.backupCodeRepository.count({
      where: { twoFactorConfig: { id: config.id }, usedAt: IsNull() },
    });

    return {
      enabled: true,
      method: config.method,
      enabledAt: config.enabledAt,
      backupCodesRemaining: remaining,
    };
  }

  async regenerateBackupCodes(userId: string, password: string): Promise<string[]> {
    const user = await this.usersService.validateCredentialsById(userId, password);
    if (!user) {
      throw new UnauthorizedException('Invalid password');
    }

    const config = await this.getConfig(userId);
    if (!config) {
      throw new BadRequestException('Two-factor authentication is not enabled');
    }

    await this.backupCodeRepository.delete({ twoFactorConfig: { id: config.id } });
    const codes = await this.generateBackupCodes(config);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.TWO_FACTOR.BACKUP_CODES_REGENERATED,
      resourceType: 'two_factor',
      resourceId: config.id,
      status: AuditStatus.SUCCESS,
    });

    return codes;
  }

  async createChallenge(
    user: User,
    rememberDevice: boolean,
    metadata: RequestMetadata,
  ): Promise<{ challengeToken: string; method: TwoFactorMethod }> {
    const config = await this.getConfig(user.id);
    if (!config) {
      throw new BadRequestException('Two-factor authentication is not enabled');
    }

    await this.challengeRepository.delete({ user: { id: user.id } });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresIn = ms(this.authConfig.API_2FA_CHALLENGE_EXPIRES_IN as ms.StringValue);

    const challenge = this.challengeRepository.create({
      user: { id: user.id } as User,
      token: tokenHash,
      method: config.method,
      rememberDevice,
      metadata: metadata as unknown as Record<string, unknown>,
      expiresAt: new Date(Date.now() + expiresIn),
    });

    if (config.method === TwoFactorMethod.EMAIL) {
      const otpCode = this.generateOtpCode();
      const otpExpiresIn = ms(this.authConfig.API_2FA_EMAIL_OTP_EXPIRES_IN as ms.StringValue);
      challenge.emailOtpHash = await bcrypt.hash(otpCode, BCRYPT_ROUNDS_BACKUP);
      challenge.emailOtpExpiresAt = new Date(Date.now() + otpExpiresIn);

      this.mailService.sendTwoFactorOtpEmail(user, otpCode).catch((error: Error) => {
        this.logger.error(`Failed to send 2FA OTP email: ${error.message}`, error.stack);
      });
    }

    await this.challengeRepository.save(challenge);

    this.auditService.log({
      actorId: user.id,
      actorType: ActorType.USER,
      eventType: EventTypes.TWO_FACTOR.CHALLENGE_CREATED,
      resourceType: 'two_factor_challenge',
      resourceId: challenge.id,
      status: AuditStatus.SUCCESS,
      metadata: { method: config.method },
    });

    return { challengeToken: rawToken, method: config.method };
  }

  async verifyChallenge(
    challengeToken: string,
    code: string,
    method: string,
  ): Promise<TwoFactorChallenge> {
    const tokenHash = this.hashToken(challengeToken);

    const challenge = await this.challengeRepository
      .createQueryBuilder('challenge')
      .addSelect('challenge.emailOtpHash')
      .leftJoinAndSelect('challenge.user', 'user')
      .where('challenge.token = :token', { token: tokenHash })
      .getOne();

    if (!challenge || challenge.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired challenge');
    }

    if (challenge.failedAttempts >= MAX_FAILED_ATTEMPTS) {
      throw new UnauthorizedException('Too many failed attempts. Please login again.');
    }

    if (method !== 'backup' && method !== (challenge.method as string)) {
      throw new UnauthorizedException('Invalid verification method for this challenge');
    }

    let isValid = false;

    if (method === 'backup') {
      isValid = await this.verifyBackupCode(challenge.user.id, code);
    } else if (challenge.method === TwoFactorMethod.TOTP) {
      const config = await this.getConfigWithSecret(challenge.user.id);
      if (config) {
        isValid = this.verifyTotpCode(config, code);
      }
    } else if (challenge.method === TwoFactorMethod.EMAIL) {
      if (challenge.emailOtpExpiresAt && challenge.emailOtpExpiresAt < new Date()) {
        throw new UnauthorizedException('Email verification code has expired');
      }
      if (challenge.emailOtpHash) {
        isValid = await bcrypt.compare(code, challenge.emailOtpHash);
      }
    }

    if (!isValid) {
      challenge.failedAttempts += 1;
      await this.challengeRepository.save(challenge);

      this.auditService.log({
        actorId: challenge.user.id,
        actorType: ActorType.USER,
        eventType: EventTypes.TWO_FACTOR.CHALLENGE_FAILED,
        resourceType: 'two_factor_challenge',
        resourceId: challenge.id,
        status: AuditStatus.FAILURE,
        metadata: { method, failedAttempts: challenge.failedAttempts },
      });

      throw new UnauthorizedException('Invalid verification code');
    }

    const challengeData = { ...challenge };
    await this.challengeRepository.remove(challenge);

    this.auditService.log({
      actorId: challenge.user.id,
      actorType: ActorType.USER,
      eventType: EventTypes.TWO_FACTOR.CHALLENGE_VERIFIED,
      resourceType: 'two_factor_challenge',
      resourceId: challengeData.id,
      status: AuditStatus.SUCCESS,
      metadata: { method },
    });

    if (method === 'backup') {
      this.auditService.log({
        actorId: challenge.user.id,
        actorType: ActorType.USER,
        eventType: EventTypes.TWO_FACTOR.BACKUP_CODE_USED,
        resourceType: 'two_factor',
        resourceId: challenge.user.id,
        status: AuditStatus.SUCCESS,
      });
    }

    return challengeData as TwoFactorChallenge;
  }

  private decryptSetupToken<T extends { userId: string; exp: number }>(
    token: string,
    userId: string,
  ): T {
    let payload: T;
    try {
      payload = decryptToken<T>(token, this.getEncryptionKey());
    } catch {
      throw new UnauthorizedException('Invalid setup token');
    }

    if (payload.userId !== userId) {
      throw new UnauthorizedException('Invalid setup token');
    }

    if (payload.exp < Date.now()) {
      throw new UnauthorizedException('Setup token has expired');
    }

    return payload;
  }

  private verifyTotpCode(config: TwoFactorConfig, code: string): boolean {
    const encryptionKey = this.getEncryptionKey();
    const secretBase32 = decrypt(
      config.totpEncryptedSecret!,
      config.totpSecretIv!,
      config.totpSecretTag!,
      encryptionKey,
    );

    const totp = new OTPAuth.TOTP({
      issuer: this.authConfig.API_2FA_APP_NAME,
      algorithm: 'SHA1',
      digits: OTP_DIGITS,
      period: TOTP_PERIOD,
      secret: OTPAuth.Secret.fromBase32(secretBase32),
    });

    const delta = totp.validate({ token: code, window: TOTP_WINDOW });
    return delta !== null;
  }

  private async verifyBackupCode(userId: string, code: string): Promise<boolean> {
    const config = await this.getConfig(userId);
    if (!config) return false;

    const unusedCodes = await this.backupCodeRepository.find({
      where: { twoFactorConfig: { id: config.id }, usedAt: IsNull() },
    });

    for (const backupCode of unusedCodes) {
      const isMatch = await bcrypt.compare(code.toUpperCase(), backupCode.codeHash);
      if (isMatch) {
        backupCode.usedAt = new Date();
        await this.backupCodeRepository.save(backupCode);
        return true;
      }
    }

    return false;
  }

  private async generateBackupCodes(config: TwoFactorConfig): Promise<string[]> {
    const codes: string[] = [];
    const entities: TwoFactorBackupCode[] = [];

    for (let i = 0; i < BACKUP_CODE_COUNT; i++) {
      const code = crypto
        .randomBytes(BACKUP_CODE_LENGTH * 2)
        .toString('hex')
        .slice(0, BACKUP_CODE_LENGTH)
        .toUpperCase();
      codes.push(code);

      const hash = await bcrypt.hash(code, BCRYPT_ROUNDS_BACKUP);
      entities.push(
        this.backupCodeRepository.create({
          twoFactorConfig: { id: config.id } as TwoFactorConfig,
          codeHash: hash,
        }),
      );
    }

    await this.backupCodeRepository.save(entities);
    return codes;
  }

  private async generateBackupCodesInTransaction(
    manager: EntityManager,
    config: TwoFactorConfig,
  ): Promise<string[]> {
    const codes: string[] = [];
    const entities: TwoFactorBackupCode[] = [];

    for (let i = 0; i < BACKUP_CODE_COUNT; i++) {
      const code = crypto
        .randomBytes(BACKUP_CODE_LENGTH * 2)
        .toString('hex')
        .slice(0, BACKUP_CODE_LENGTH)
        .toUpperCase();
      codes.push(code);

      const hash = await bcrypt.hash(code, BCRYPT_ROUNDS_BACKUP);
      entities.push(
        manager.create(TwoFactorBackupCode, {
          twoFactorConfig: { id: config.id } as TwoFactorConfig,
          codeHash: hash,
        }),
      );
    }

    await manager.save(entities);
    return codes;
  }

  private generateOtpCode(): string {
    const max = Math.pow(10, OTP_DIGITS);
    const code = crypto.randomInt(0, max);
    return code.toString().padStart(OTP_DIGITS, '0');
  }
}
