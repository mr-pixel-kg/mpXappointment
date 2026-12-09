import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { paginateRawAndEntities, Pagination } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';

import { StorageConfig } from '../../config/storage.config';
import { AVATAR_VALIDATION, StoragePaths } from '../../storage/constants/storage.constants';
import { ImageService } from '../../storage/image.service';
import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { type CreateMediaInput, MediaService } from '../media/media.service';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { Session } from '../sessions/entities/session.entity';
import { SessionsService } from '../sessions/sessions.service';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';
import { AdminUserQueryDto, AdminUserSortField } from './dto/admin-user-query.dto';
import {
  AdminUserDetailResponseDto,
  AdminUserResponseDto,
  AdminUserStatsDto,
  UserMembershipDto,
  UserSessionDto,
} from './dto/admin-user-response.dto';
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
  private readonly storageBucket: string;

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
    private readonly sessionsService: SessionsService,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly storageService: StorageService,
    private readonly mediaService: MediaService,
    private readonly auditService: AuditService,
    private readonly imageService: ImageService,
    private readonly configService: ConfigService,
  ) {
    const storageConfig = this.configService.getOrThrow<StorageConfig>('storage');
    this.storageBucket = storageConfig.API_STORAGE_BUCKET;
  }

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
    return await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.emailVerificationToken')
      .where('user.emailVerificationToken = :token', { token })
      .andWhere('user.emailVerificationTokenExpiresAt > :now', { now: new Date() })
      .getOne();
  }

  async verifyEmail(token: string): Promise<User> {
    const user = await this.findByVerificationToken(token);
    if (!user) {
      throw new NotFoundException('Invalid or expired verification token');
    }

    const result = await this.userRepository
      .createQueryBuilder()
      .update(User)
      .set({
        emailVerifiedAt: new Date(),
        emailVerificationToken: () => 'NULL',
        emailVerificationTokenExpiresAt: () => 'NULL',
      })
      .where('id = :id', { id: user.id })
      .andWhere('emailVerificationToken = :token', { token })
      .execute();

    if (result.affected === 0) {
      throw new NotFoundException('Invalid or expired verification token');
    }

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
    return await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordResetToken')
      .where('user.passwordResetToken = :token', { token })
      .andWhere('user.passwordResetTokenExpiresAt > :now', { now: new Date() })
      .getOne();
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

  private async softDeleteUserMemberships(userId: string): Promise<void> {
    const memberships = await this.membershipsService.findByUser(userId);
    if (memberships.length > 0) {
      const membershipIds = memberships.map((m) => m.id);
      await this.membershipRepository.softDelete(membershipIds);
      this.logger.debug(`Soft deleted ${memberships.length} memberships for user: ${userId}`);
    }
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
    await this.softDeleteUserMemberships(userId);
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

    const processedImage = await this.imageService.processSquareImage(
      file.buffer,
      AVATAR_VALIDATION,
    );
    const filename = StoragePaths.generateTimestampedFilename(processedImage.extension);
    const objectKey = StoragePaths.userAvatar(userId, filename);

    const uploadResult = await this.storageService.uploadFile(
      this.storageBucket,
      objectKey,
      processedImage.buffer,
      {
        contentType: processedImage.mimeType,
        size: processedImage.buffer.length,
      },
    );

    const mediaInput: CreateMediaInput = {
      bucket: this.storageBucket,
      key: objectKey,
      originalName: file.originalname,
      mimeType: processedImage.mimeType,
      size: processedImage.buffer.length,
      etag: uploadResult.etag,
    };

    user.avatar = await this.mediaService.create(mediaInput);
    const updatedUser = await this.userRepository.save(user);

    if (oldAvatar) {
      await this.mediaService.softDelete(oldAvatar.id);
    }

    this.logger.debug(`Avatar updated for user ${userId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.AVATAR_UPLOADED,
      resourceType: 'user',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
      changes: {
        avatarId: { old: oldAvatar?.id ?? null, new: user.avatar.id },
        avatarUrl: {
          old: oldAvatar ? this.mediaService.getUrl(oldAvatar) : null,
          new: this.mediaService.getUrl(user.avatar),
        },
      },
    });

    return updatedUser;
  }

  async deleteAvatar(userId: string): Promise<User> {
    const user = await this.findById(userId);

    if (!user.avatar) {
      throw new NotFoundException('User does not have an avatar');
    }

    const oldAvatar = user.avatar;
    const oldAvatarUrl = this.mediaService.getUrl(oldAvatar);

    user.avatar = null;
    const updatedUser = await this.userRepository.save(user);

    await this.mediaService.softDelete(oldAvatar.id);

    this.logger.debug(`Avatar deleted for user ${userId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.AVATAR_DELETED,
      resourceType: 'user',
      resourceId: userId,
      status: AuditStatus.SUCCESS,
      changes: {
        avatarId: { old: oldAvatar.id, new: null },
        avatarUrl: { old: oldAvatarUrl, new: null },
      },
    });

    return updatedUser;
  }

  async findAllPaginated(query: AdminUserQueryDto): Promise<Pagination<AdminUserResponseDto>> {
    const {
      page = 1,
      limit = 20,
      search,
      role,
      emailVerified,
      createdFrom,
      createdTo,
      sortBy = AdminUserSortField.CREATED_AT,
      sortOrder = SortOrder.DESC,
    } = query;

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.avatar', 'avatar')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT membership.id)', 'count')
          .from('memberships', 'membership')
          .where('membership.userId = user.id')
          .andWhere('membership.deletedAt IS NULL');
      }, 'organizationCount');

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(user.email) LIKE :search OR LOWER(user.username) LIKE :search OR LOWER(user.firstName) LIKE :search OR LOWER(user.lastName) LIKE :search)',
        { search: searchTerm },
      );
    }

    if (role) {
      queryBuilder.andWhere('user.role = :role', { role });
    }

    if (emailVerified !== undefined) {
      if (emailVerified) {
        queryBuilder.andWhere('user.emailVerifiedAt IS NOT NULL');
      } else {
        queryBuilder.andWhere('user.emailVerifiedAt IS NULL');
      }
    }

    if (createdFrom) {
      queryBuilder.andWhere('user.createdAt >= :createdFrom', {
        createdFrom: new Date(createdFrom),
      });
    }

    if (createdTo) {
      queryBuilder.andWhere('user.createdAt <= :createdTo', {
        createdTo: new Date(createdTo),
      });
    }

    const sortOrderValue = sortOrder === SortOrder.ASC ? 'ASC' : 'DESC';
    switch (sortBy) {
      case AdminUserSortField.USERNAME:
        queryBuilder.orderBy('user.username', sortOrderValue);
        break;
      case AdminUserSortField.EMAIL:
        queryBuilder.orderBy('user.email', sortOrderValue);
        break;
      case AdminUserSortField.ORGANIZATION_COUNT:
        queryBuilder.orderBy('organizationCount', sortOrderValue);
        break;
      case AdminUserSortField.CREATED_AT:
      default:
        queryBuilder.orderBy('user.createdAt', sortOrderValue);
        break;
    }

    const [result, raw] = await paginateRawAndEntities<User>(queryBuilder, { page, limit });

    const items = result.items.map((user, index) => {
      const rawRow = raw[index] as Record<string, unknown>;
      return {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName ?? null,
        lastName: user.lastName ?? null,
        role: user.role,
        avatar: user.avatar,
        emailVerifiedAt: user.emailVerifiedAt ?? null,
        organizationCount: Number(rawRow?.organizationCount) || 0,
        createdAt: user.createdAt,
      };
    });

    return {
      items,
      meta: result.meta,
      links: result.links,
    };
  }

  async findByIdWithDetails(userId: string): Promise<AdminUserDetailResponseDto> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const memberships = await this.userRepository.manager
      .getRepository(Membership)
      .createQueryBuilder('membership')
      .innerJoinAndSelect('membership.organization', 'organization')
      .where('membership.userId = :userId', { userId })
      .andWhere('membership.deletedAt IS NULL')
      .andWhere('organization.deletedAt IS NULL')
      .orderBy('membership.createdAt', 'DESC')
      .getMany();

    const membershipDtos: UserMembershipDto[] = memberships.map((m) => ({
      membershipId: m.id,
      organizationId: m.organization.id,
      organizationName: m.organization.name,
      organizationSlug: m.organization.slug,
      role: m.role,
      joinedAt: m.createdAt,
    }));

    const sessions = await this.userRepository.manager
      .getRepository(Session)
      .createQueryBuilder('session')
      .leftJoinAndSelect('session.impersonatorSession', 'impersonatorSession')
      .leftJoinAndSelect('impersonatorSession.user', 'impersonator')
      .where('session.userId = :userId', { userId })
      .andWhere('session.isValid = :isValid', { isValid: true })
      .orderBy('session.createdAt', 'DESC')
      .getMany();

    const sessionDtos: UserSessionDto[] = sessions.map((s) => ({
      id: s.id,
      browser: s.browser,
      os: s.os,
      device: s.device,
      ipAddress: s.ipAddress,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      impersonatedBy: s.impersonatorSession?.user
        ? {
            id: s.impersonatorSession.user.id,
            username: s.impersonatorSession.user.username,
            email: s.impersonatorSession.user.email,
            firstName: s.impersonatorSession.user.firstName ?? null,
            lastName: s.impersonatorSession.user.lastName ?? null,
          }
        : null,
    }));

    const stats = await this.getUserStats(userId, memberships);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName ?? null,
      lastName: user.lastName ?? null,
      role: user.role,
      avatar: user.avatar,
      emailVerifiedAt: user.emailVerifiedAt ?? null,
      organizationCount: memberships.length,
      createdAt: user.createdAt,
      memberships: membershipDtos,
      sessions: sessionDtos,
      stats,
    };
  }

  private async getUserStats(
    userId: string,
    memberships: Membership[],
  ): Promise<AdminUserStatsDto> {
    const ownedOrganizations = memberships.filter((m) => m.role === OrganizationRole.OWNER).length;

    const calendarCount = await this.userRepository.manager
      .createQueryBuilder()
      .select('COUNT(DISTINCT cm.id)', 'count')
      .from('calendar_members', 'cm')
      .where('cm.userId = :userId', { userId })
      .getRawOne<{ count: string }>();

    const appointmentCount = await this.userRepository.manager
      .createQueryBuilder()
      .select('COUNT(DISTINCT a.id)', 'count')
      .from('appointments', 'a')
      .innerJoin('calendar_members', 'cm', 'cm.calendarId = a.calendarId')
      .where('cm.userId = :userId', { userId })
      .getRawOne<{ count: string }>();

    return {
      totalOrganizations: memberships.length,
      ownedOrganizations,
      totalCalendars: Number(calendarCount?.count) || 0,
      totalAppointments: Number(appointmentCount?.count) || 0,
    };
  }

  async adminUpdateUser(
    userId: string,
    dto: AdminUpdateUserDto,
    adminUserId: string,
  ): Promise<User> {
    const user = await this.findById(userId);

    if (userId === adminUserId && dto.role && dto.role !== user.role) {
      throw new BadRequestException('Cannot change your own role');
    }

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

    if (dto.role && dto.role !== user.role) {
      changes.role = { old: user.role, new: dto.role };
    }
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

    if (Object.keys(changes).length > 0) {
      await this.userRepository.update(userId, dto);
      this.logger.debug(`Admin updated user ${userId}: ${JSON.stringify(changes)}`);

      this.auditService.log({
        actorId: adminUserId,
        actorType: ActorType.USER,
        eventType: EventTypes.USER.ADMIN_UPDATED,
        resourceType: 'user',
        resourceId: userId,
        resourceName: user.email,
        status: AuditStatus.SUCCESS,
        changes,
      });
    }

    return this.findById(userId);
  }

  async adminDeleteUser(userId: string, adminUserId: string): Promise<void> {
    const user = await this.findById(userId);

    if (userId === adminUserId) {
      throw new BadRequestException('Cannot delete your own account via admin endpoint');
    }

    await this.sessionsService.invalidateAllUserSessions(userId);
    await this.softDeleteUserMemberships(userId);
    await this.userRepository.softDelete(userId);
    this.logger.debug(`Admin deleted user: ${userId}`);

    this.auditService.log({
      actorId: adminUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.ADMIN_DELETED,
      resourceType: 'user',
      resourceId: userId,
      resourceName: user.email,
      status: AuditStatus.SUCCESS,
    });
  }

  async adminSendPasswordReset(userId: string, adminUserId: string): Promise<void> {
    const user = await this.findById(userId);

    const token = crypto.randomBytes(32).toString('hex');
    const expiry = new Date();
    expiry.setHours(expiry.getHours() + PASSWORD_RESET_TOKEN_EXPIRY_HOURS);

    await this.userRepository.update(userId, {
      passwordResetToken: token,
      passwordResetTokenExpiresAt: expiry,
    });

    this.logger.debug(`Admin initiated password reset for user: ${userId}`);

    this.auditService.log({
      actorId: adminUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.ADMIN_PASSWORD_RESET,
      resourceType: 'user',
      resourceId: userId,
      resourceName: user.email,
      status: AuditStatus.SUCCESS,
    });
  }

  async adminInvalidateSessions(
    userId: string,
    adminUserId: string,
  ): Promise<{ invalidatedCount: number }> {
    const user = await this.findById(userId);

    const sessions = await this.sessionsService.findUserSessions(userId);
    const invalidatedCount = sessions.length;

    await this.sessionsService.invalidateAllUserSessions(userId);
    this.logger.debug(`Admin invalidated ${invalidatedCount} sessions for user: ${userId}`);

    this.auditService.log({
      actorId: adminUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.USER.ADMIN_SESSIONS_INVALIDATED,
      resourceType: 'user',
      resourceId: userId,
      resourceName: user.email,
      status: AuditStatus.SUCCESS,
      metadata: { invalidatedCount },
    });

    return { invalidatedCount };
  }

  async validateCredentialsById(userId: string, password: string): Promise<User | null> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :userId', { userId })
      .getOne();

    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  async updateTwoFactorEnabled(userId: string, enabled: boolean): Promise<void> {
    await this.userRepository.update(userId, { twoFactorEnabled: enabled });
  }
}
