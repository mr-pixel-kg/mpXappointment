import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import sharp from 'sharp';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import type { Media } from '../media/entities/media.entity';
import { type CreateMediaInput, MediaService } from '../media/media.service';
import { SessionsService } from '../sessions/sessions.service';
import { StorageService } from '../../storage/storage.service';
import { AVATAR_BUCKET, AVATAR_OUTPUT_SIZE } from './constants/avatar.constants';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';

const PASSWORD_SALT_ROUNDS = 12;
const VERIFICATION_TOKEN_EXPIRY_HOURS = 24;
const PASSWORD_RESET_TOKEN_EXPIRY_HOURS = 1;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly sessionsService: SessionsService,
    private readonly storageService: StorageService,
    private readonly mediaService: MediaService,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: [{ email: dto.email }, { username: dto.username }],
    });

    if (existingUser) {
      if (existingUser.email === dto.email) {
        throw new ConflictException('A user with this email already exists');
      }
      throw new ConflictException('A user with this username already exists');
    }

    const hashedPassword = await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS);

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpiry = new Date();
    verificationExpiry.setHours(verificationExpiry.getHours() + VERIFICATION_TOKEN_EXPIRY_HOURS);

    const user = this.userRepository.create({
      ...dto,
      password: hashedPassword,
      emailVerificationToken: verificationToken,
      emailVerificationTokenExpiresAt: verificationExpiry,
    });

    const savedUser = await this.userRepository.save(user);
    this.logger.debug(`User created: ${savedUser.id}`);

    return savedUser;
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByEmail(email: string, includePassword = false): Promise<User | null> {
    const query = this.userRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email: email.toLowerCase() });

    if (includePassword) {
      query.addSelect('user.password');
    }

    return query.getOne();
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { username: username.toLowerCase() },
    });
  }

  async validateCredentials(email: string, password: string): Promise<User | null> {
    const user = await this.findByEmail(email, true);
    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  async generateVerificationToken(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const expiry = new Date();
    expiry.setHours(expiry.getHours() + VERIFICATION_TOKEN_EXPIRY_HOURS);

    await this.userRepository.update(userId, {
      emailVerificationToken: token,
      emailVerificationTokenExpiresAt: expiry,
    });

    return token;
  }

  async findByVerificationToken(token: string): Promise<User | null> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.emailVerificationToken')
      .where('user.emailVerificationToken = :token', { token })
      .andWhere('user.emailVerificationTokenExpiresAt > :now', { now: new Date() })
      .getOne();

    return user;
  }

  async verifyEmail(token: string): Promise<User> {
    const user = await this.findByVerificationToken(token);
    if (!user) {
      throw new NotFoundException('Invalid or expired verification token');
    }

    await this.userRepository.update(user.id, {
      emailVerifiedAt: new Date(),
      emailVerificationToken: undefined,
      emailVerificationTokenExpiresAt: undefined,
    });

    this.logger.debug(`Email verified for user: ${user.id}`);
    return this.findById(user.id);
  }

  async generatePasswordResetToken(email: string): Promise<string | null> {
    const user = await this.findByEmail(email);
    if (!user) {
      return null;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiry = new Date();
    expiry.setHours(expiry.getHours() + PASSWORD_RESET_TOKEN_EXPIRY_HOURS);

    await this.userRepository.update(user.id, {
      passwordResetToken: token,
      passwordResetTokenExpiresAt: expiry,
    });

    return token;
  }

  async findByPasswordResetToken(token: string): Promise<User | null> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordResetToken')
      .where('user.passwordResetToken = :token', { token })
      .andWhere('user.passwordResetTokenExpiresAt > :now', { now: new Date() })
      .getOne();

    return user;
  }

  async resetPassword(token: string, newPassword: string): Promise<User> {
    const user = await this.findByPasswordResetToken(token);
    if (!user) {
      throw new NotFoundException('Invalid or expired password reset token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS);

    await this.userRepository.update(user.id, {
      password: hashedPassword,
      passwordResetToken: undefined,
      passwordResetTokenExpiresAt: undefined,
    });

    this.logger.debug(`Password reset for user: ${user.id}`);
    return this.findById(user.id);
  }

  async updateProfile(userId: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findById(userId);

    if (dto.email && dto.email !== user.email) {
      const existingUser = await this.findByEmail(dto.email);
      if (existingUser) {
        throw new ConflictException('A user with this email already exists');
      }
    }

    if (dto.username && dto.username !== user.username) {
      const existingUser = await this.findByUsername(dto.username);
      if (existingUser) {
        throw new ConflictException('A user with this username already exists');
      }
    }

    const changes: Record<string, { old: unknown; new: unknown }> = {};
    if (dto.email && dto.email !== user.email) {
      changes.email = { old: user.email, new: dto.email };
    }
    if (dto.username && dto.username !== user.username) {
      changes.username = { old: user.username, new: dto.username };
    }
    if (dto.firstName && dto.firstName !== user.firstName) {
      changes.firstName = { old: user.firstName, new: dto.firstName };
    }
    if (dto.lastName && dto.lastName !== user.lastName) {
      changes.lastName = { old: user.lastName, new: dto.lastName };
    }

    await this.userRepository.update(userId, dto);
    this.logger.debug(`Profile updated for user: ${userId}`);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.USER.PROFILE_UPDATED,
        resourceType: 'user',
        resourceId: userId,
        status: AuditStatus.SUCCESS,
        changes,
      });
    }

    return this.findById(userId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id: userId })
      .getOne();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, PASSWORD_SALT_ROUNDS);
    await this.userRepository.update(userId, { password: hashedPassword });

    this.logger.debug(`Password changed for user: ${userId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.PASSWORD_CHANGED,
      resourceType: 'user',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
    });
  }

  async softDelete(userId: string): Promise<void> {
    await this.userRepository.softDelete(userId);
    this.logger.debug(`User soft deleted: ${userId}`);
  }

  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id: userId })
      .getOne();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Password is incorrect');
    }

    await this.sessionsService.invalidateAllUserSessions(userId);
    await this.userRepository.softDelete(userId);
    this.logger.debug(`User account deleted: ${userId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.DELETED,
      resourceType: 'user',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
    });
  }

  async uploadAvatar(userId: string, file: Express.Multer.File): Promise<User> {
    const user = await this.findById(userId);
    const oldAvatar = user.avatar;

    const processedImage = await this.processAvatar(file.buffer);
    const objectKey = `${userId}/${Date.now()}.webp`;

    await this.storageService.ensureBucket(AVATAR_BUCKET, true);

    const uploadResult = await this.storageService.uploadFile(
      AVATAR_BUCKET,
      objectKey,
      processedImage,
      {
        contentType: 'image/webp',
        size: processedImage.length,
      },
    );

    const mediaInput: CreateMediaInput = {
      bucket: AVATAR_BUCKET,
      key: objectKey,
      originalName: file.originalname,
      mimeType: 'image/webp',
      size: processedImage.length,
      etag: uploadResult.etag,
    };

    const newMedia = await this.mediaService.create(mediaInput);

    user.avatar = newMedia;
    const updatedUser = await this.userRepository.save(user);

    if (oldAvatar) {
      await this.deleteAvatarMedia(oldAvatar);
    }

    this.logger.debug(`Avatar updated for user ${userId}`);
    return updatedUser;
  }

  private async processAvatar(buffer: Buffer): Promise<Buffer> {
    const image = sharp(buffer);
    const metadata = await image.metadata();

    const width = metadata.width || AVATAR_OUTPUT_SIZE;
    const height = metadata.height || AVATAR_OUTPUT_SIZE;
    const size = Math.min(width, height);

    return image
      .extract({
        left: Math.floor((width - size) / 2),
        top: Math.floor((height - size) / 2),
        width: size,
        height: size,
      })
      .resize(AVATAR_OUTPUT_SIZE, AVATAR_OUTPUT_SIZE)
      .webp({ quality: 85 })
      .toBuffer();
  }

  async deleteAvatar(userId: string): Promise<User> {
    const user = await this.findById(userId);

    if (!user.avatar) {
      throw new NotFoundException('User does not have an avatar');
    }

    const avatarToDelete = user.avatar;

    user.avatar = null;
    const updatedUser = await this.userRepository.save(user);

    await this.deleteAvatarMedia(avatarToDelete);

    this.logger.debug(`Avatar deleted for user ${userId}`);
    return updatedUser;
  }

  private async deleteAvatarMedia(media: Media): Promise<void> {
    await this.storageService.delete(media.bucket, media.key);
    await this.mediaService.hardDelete(media.id);
  }
}
