import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
} from '../../test/mocks';
import { createMockUser, createUnverifiedUser, resetUserFactory } from '../../test/factories';
import { createMockMedia } from '../../test/factories';
import { ImageService } from '../../storage/image.service';
import { AuditService } from '../audit/audit.service';
import { Membership } from '../memberships/entities/membership.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { SessionsService } from '../sessions/sessions.service';
import { StorageService } from '../../storage/storage.service';
import { MediaService } from '../media/media.service';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

const TEST_STORAGE_BUCKET = 'mpxappointment';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('$2b$12$mockedhashedpassword'),
  compare: jest.fn(),
}));

jest.mock('crypto', () => ({
  randomBytes: jest.fn().mockReturnValue({
    toString: jest
      .fn()
      .mockReturnValue('mockedtoken64chars0123456789abcdef0123456789abcdef012345678901'),
  }),
}));

jest.mock('sharp', () => {
  return jest.fn(() => ({
    metadata: jest.fn().mockResolvedValue({ width: 512, height: 512 }),
    resize: jest.fn().mockReturnThis(),
    extract: jest.fn().mockReturnThis(),
    webp: jest.fn().mockReturnThis(),
    toBuffer: jest.fn().mockResolvedValue(Buffer.from('processed-image')),
  }));
});

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: MockRepository<User>;
  let membershipRepository: MockRepository<Membership>;
  let mockSessionsService: jest.Mocked<SessionsService>;
  let mockMembershipsService: jest.Mocked<MembershipsService>;
  let mockStorageService: jest.Mocked<StorageService>;
  let mockMediaService: jest.Mocked<MediaService>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockImageService: jest.Mocked<ImageService>;
  let mockConfigService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    resetUserFactory();

    userRepository = createMockRepository<User>();
    membershipRepository = createMockRepository<Membership>();
    mockSessionsService = {
      invalidateAllUserSessions: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<SessionsService>;
    mockMembershipsService = {
      findByUser: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<MembershipsService>;
    mockStorageService = {
      ensureBucket: jest.fn().mockResolvedValue(undefined),
      uploadFile: jest.fn().mockResolvedValue({ etag: 'test-etag' }),
      delete: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<StorageService>;
    mockMediaService = {
      create: jest.fn(),
      hardDelete: jest.fn().mockResolvedValue(undefined),
      getUrl: jest.fn().mockReturnValue('http://localhost:3000/test-url'),
      softDelete: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<MediaService>;
    mockAuditService = {
      log: jest.fn(),
      logSync: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;
    mockImageService = {
      processSquareImage: jest.fn().mockResolvedValue({
        buffer: Buffer.from('processed-image'),
        mimeType: 'image/webp',
        extension: 'webp',
      }),
    } as unknown as jest.Mocked<ImageService>;
    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue({ API_STORAGE_BUCKET: TEST_STORAGE_BUCKET }),
    } as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(Membership), useValue: membershipRepository },
        { provide: SessionsService, useValue: mockSessionsService },
        { provide: MembershipsService, useValue: mockMembershipsService },
        { provide: StorageService, useValue: mockStorageService },
        { provide: MediaService, useValue: mockMediaService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: ImageService, useValue: mockImageService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createUserDto = {
      username: 'newuser',
      email: 'new@example.com',
      password: 'password123',
      firstName: 'New',
      lastName: 'User',
    };

    it('should create a new user with hashed password', async () => {
      userRepository.findOne!.mockResolvedValue(null);
      userRepository.create!.mockImplementation((dto) => ({ ...dto, id: 'new-id' }) as User);
      userRepository.save!.mockImplementation((user) => Promise.resolve(user as User));

      const result = await service.create(createUserDto);

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12);
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'new@example.com',
          username: 'newuser',
          password: '$2b$12$mockedhashedpassword',
          emailVerificationToken: expect.any(String),
          emailVerificationTokenExpiresAt: expect.any(Date),
        }),
      );
      expect(userRepository.save).toHaveBeenCalled();
      expect(result.id).toBe('new-id');
    });

    it('should throw ConflictException when email already exists', async () => {
      const existingUser = createMockUser({ email: 'new@example.com' });
      userRepository.findOne!.mockResolvedValue(existingUser);

      await expect(service.create(createUserDto)).rejects.toThrow(
        new ConflictException('A user with this email already exists'),
      );
    });

    it('should throw ConflictException when username already exists', async () => {
      const existingUser = createMockUser({
        username: 'newuser',
        email: 'other@example.com',
      });
      userRepository.findOne!.mockResolvedValue(existingUser);

      await expect(service.create(createUserDto)).rejects.toThrow(
        new ConflictException('A user with this username already exists'),
      );
    });

    it('should generate verification token with 24 hour expiry', async () => {
      userRepository.findOne!.mockResolvedValue(null);
      userRepository.create!.mockImplementation((dto) => ({ ...dto, id: 'new-id' }) as User);
      userRepository.save!.mockImplementation((user) => Promise.resolve(user as User));

      const beforeCreate = new Date();
      await service.create(createUserDto);
      const afterCreate = new Date();

      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          emailVerificationTokenExpiresAt: expect.any(Date),
        }),
      );

      const createCall = (userRepository.create as jest.Mock).mock.calls[0][0];
      const expiryDate = createCall.emailVerificationTokenExpiresAt as Date;
      const expectedMinExpiry = new Date(beforeCreate.getTime() + 24 * 60 * 60 * 1000);
      const expectedMaxExpiry = new Date(afterCreate.getTime() + 24 * 60 * 60 * 1000);

      expect(expiryDate.getTime()).toBeGreaterThanOrEqual(expectedMinExpiry.getTime() - 1000);
      expect(expiryDate.getTime()).toBeLessThanOrEqual(expectedMaxExpiry.getTime() + 1000);
    });
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      const mockUser = createMockUser();
      userRepository.findOne!.mockResolvedValue(mockUser);

      const result = await service.findById('user-1');

      expect(result).toEqual(mockUser);
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'user-1' },
      });
    });

    it('should throw NotFoundException when user not found', async () => {
      userRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('User not found'),
      );
    });
  });

  describe('findByEmail', () => {
    it('should return user without password by default', async () => {
      const mockUser = createMockUser();
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByEmail('test@example.com');

      expect(result).toEqual(mockUser);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('user.email = :email', {
        email: 'test@example.com',
      });
      expect(mockQueryBuilder.addSelect).not.toHaveBeenCalled();
    });

    it('should include password when requested', async () => {
      const mockUser = createMockUser();
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      await service.findByEmail('test@example.com', true);

      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith('user.password');
    });

    it('should return null when user not found', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByEmail('notfound@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findByUsername', () => {
    it('should find user by lowercase username', async () => {
      const mockUser = createMockUser();
      userRepository.findOne!.mockResolvedValue(mockUser);

      const result = await service.findByUsername('TestUser');

      expect(result).toEqual(mockUser);
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { username: 'testuser' },
      });
    });

    it('should return null when user not found', async () => {
      userRepository.findOne!.mockResolvedValue(null);

      const result = await service.findByUsername('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('validateCredentials', () => {
    it('should return user when credentials are valid', async () => {
      const mockUser = createMockUser({ password: '$2b$12$hashedpassword' });
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateCredentials('test@example.com', 'password123');

      expect(result).toEqual(mockUser);
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', '$2b$12$hashedpassword');
    });

    it('should return null when user not found', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.validateCredentials('notfound@example.com', 'password123');

      expect(result).toBeNull();
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should return null when password is invalid', async () => {
      const mockUser = createMockUser();
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await service.validateCredentials('test@example.com', 'wrongpassword');

      expect(result).toBeNull();
    });
  });

  describe('generateVerificationToken', () => {
    it('should update user with new verification token', async () => {
      userRepository.update!.mockResolvedValue({ affected: 1 } as never);

      const result = await service.generateVerificationToken('user-1');

      expect(result).toBe('mockedtoken64chars0123456789abcdef0123456789abcdef012345678901');
      expect(crypto.randomBytes).toHaveBeenCalledWith(32);
      expect(userRepository.update).toHaveBeenCalledWith('user-1', {
        emailVerificationToken: expect.any(String),
        emailVerificationTokenExpiresAt: expect.any(Date),
      });
    });
  });

  describe('findByVerificationToken', () => {
    it('should return user with valid non-expired token', async () => {
      const mockUser = createUnverifiedUser();
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByVerificationToken('valid-token');

      expect(result).toEqual(mockUser);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('user.emailVerificationToken = :token', {
        token: 'valid-token',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'user.emailVerificationTokenExpiresAt > :now',
        { now: expect.any(Date) },
      );
    });

    it('should return null for invalid or expired token', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByVerificationToken('invalid-token');

      expect(result).toBeNull();
    });
  });

  describe('verifyEmail', () => {
    it('should verify email and clear token', async () => {
      const mockUser = createUnverifiedUser();
      const verifiedUser = createMockUser({ emailVerifiedAt: new Date() });
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      userRepository.update!.mockResolvedValue({ affected: 1 } as never);
      userRepository.findOne!.mockResolvedValue(verifiedUser);

      const result = await service.verifyEmail('valid-token');

      expect(userRepository.update).toHaveBeenCalledWith(mockUser.id, {
        emailVerifiedAt: expect.any(Date),
        emailVerificationToken: undefined,
        emailVerificationTokenExpiresAt: undefined,
      });
      expect(result.emailVerifiedAt).toBeDefined();
    });

    it('should throw NotFoundException for invalid token', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      await expect(service.verifyEmail('invalid-token')).rejects.toThrow(
        new NotFoundException('Invalid or expired verification token'),
      );
    });
  });

  describe('generatePasswordResetToken', () => {
    it('should generate token for existing user', async () => {
      const mockUser = createMockUser();
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      userRepository.update!.mockResolvedValue({ affected: 1 } as never);

      const result = await service.generatePasswordResetToken('test@example.com');

      expect(result).toBe('mockedtoken64chars0123456789abcdef0123456789abcdef012345678901');
      expect(userRepository.update).toHaveBeenCalledWith(mockUser.id, {
        passwordResetToken: expect.any(String),
        passwordResetTokenExpiresAt: expect.any(Date),
      });
    });

    it('should return null for non-existent user', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.generatePasswordResetToken('notfound@example.com');

      expect(result).toBeNull();
      expect(userRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('findByPasswordResetToken', () => {
    it('should return user with valid non-expired token', async () => {
      const mockUser = createMockUser({
        passwordResetToken: 'valid-token',
        passwordResetTokenExpiresAt: new Date(Date.now() + 3600000),
      });
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByPasswordResetToken('valid-token');

      expect(result).toEqual(mockUser);
    });

    it('should return null for invalid or expired token', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findByPasswordResetToken('invalid-token');

      expect(result).toBeNull();
    });
  });

  describe('resetPassword', () => {
    it('should reset password and clear token', async () => {
      const mockUser = createMockUser({
        passwordResetToken: 'valid-token',
        passwordResetTokenExpiresAt: new Date(Date.now() + 3600000),
      });
      const updatedUser = createMockUser();
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      userRepository.update!.mockResolvedValue({ affected: 1 } as never);
      userRepository.findOne!.mockResolvedValue(updatedUser);

      const result = await service.resetPassword('valid-token', 'newpassword');

      expect(bcrypt.hash).toHaveBeenCalledWith('newpassword', 12);
      expect(userRepository.update).toHaveBeenCalledWith(mockUser.id, {
        password: '$2b$12$mockedhashedpassword',
        passwordResetToken: undefined,
        passwordResetTokenExpiresAt: undefined,
      });
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException for invalid token', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      await expect(service.resetPassword('invalid-token', 'newpassword')).rejects.toThrow(
        new NotFoundException('Invalid or expired password reset token'),
      );
    });
  });

  describe('updateProfile', () => {
    it('should update user profile', async () => {
      const mockUser = createMockUser();
      const updatedUser = createMockUser({ firstName: 'Updated' });
      userRepository.findOne!.mockResolvedValue(mockUser);
      userRepository.update!.mockResolvedValue({ affected: 1 } as never);

      userRepository.findOne!.mockResolvedValueOnce(mockUser);
      userRepository.findOne!.mockResolvedValueOnce(updatedUser);

      const result = await service.updateProfile('user-1', {
        firstName: 'Updated',
      });

      expect(userRepository.update).toHaveBeenCalledWith('user-1', {
        firstName: 'Updated',
      });
      expect(result.firstName).toBe('Updated');
    });

    it('should throw ConflictException when email is taken', async () => {
      const mockUser = createMockUser({ email: 'current@example.com' });
      const existingUser = createMockUser({ email: 'taken@example.com' });
      userRepository.findOne!.mockResolvedValue(mockUser);

      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(existingUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      await expect(service.updateProfile('user-1', { email: 'taken@example.com' })).rejects.toThrow(
        new ConflictException('A user with this email already exists'),
      );
    });

    it('should throw ConflictException when username is taken', async () => {
      const mockUser = createMockUser({ username: 'currentuser' });
      const existingUser = createMockUser({ username: 'takenuser' });
      userRepository.findOne!.mockResolvedValueOnce(mockUser).mockResolvedValueOnce(existingUser);

      await expect(service.updateProfile('user-1', { username: 'takenuser' })).rejects.toThrow(
        new ConflictException('A user with this username already exists'),
      );
    });

    it('should allow updating to same email', async () => {
      const mockUser = createMockUser({ email: 'same@example.com' });
      userRepository.findOne!.mockResolvedValue(mockUser);
      userRepository.update!.mockResolvedValue({ affected: 1 } as never);

      await service.updateProfile('user-1', { email: 'same@example.com' });

      expect(userRepository.update).toHaveBeenCalled();
    });
  });

  describe('changePassword', () => {
    it('should change password when current password is correct', async () => {
      const mockUser = createMockUser({ password: '$2b$12$currenthash' });
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      userRepository.update!.mockResolvedValue({ affected: 1 } as never);

      await service.changePassword('user-1', {
        currentPassword: 'currentpass',
        newPassword: 'newpass123',
      });

      expect(bcrypt.compare).toHaveBeenCalledWith('currentpass', '$2b$12$currenthash');
      expect(bcrypt.hash).toHaveBeenCalledWith('newpass123', 12);
      expect(userRepository.update).toHaveBeenCalledWith('user-1', {
        password: '$2b$12$mockedhashedpassword',
      });
    });

    it('should throw UnauthorizedException when current password is incorrect', async () => {
      const mockUser = createMockUser();
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.changePassword('user-1', {
          currentPassword: 'wrongpass',
          newPassword: 'newpass123',
        }),
      ).rejects.toThrow(new UnauthorizedException('Current password is incorrect'));
    });

    it('should throw NotFoundException when user not found', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      await expect(
        service.changePassword('nonexistent', {
          currentPassword: 'pass',
          newPassword: 'newpass',
        }),
      ).rejects.toThrow(new NotFoundException('User not found'));
    });
  });

  describe('softDelete', () => {
    it('should soft delete user', async () => {
      userRepository.softDelete!.mockResolvedValue({ affected: 1 } as never);

      await service.softDelete('user-1');

      expect(userRepository.softDelete).toHaveBeenCalledWith('user-1');
    });
  });

  describe('deleteAccount', () => {
    it('should delete account and invalidate sessions', async () => {
      const mockUser = createMockUser({ password: '$2b$12$hash' });
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      userRepository.softDelete!.mockResolvedValue({ affected: 1 } as never);

      await service.deleteAccount('user-1', 'correctpassword');

      expect(mockSessionsService.invalidateAllUserSessions).toHaveBeenCalledWith('user-1');
      expect(userRepository.softDelete).toHaveBeenCalledWith('user-1');
    });

    it('should throw UnauthorizedException when password is incorrect', async () => {
      const mockUser = createMockUser();
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(mockUser);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.deleteAccount('user-1', 'wrongpassword')).rejects.toThrow(
        new UnauthorizedException('Password is incorrect'),
      );

      expect(mockSessionsService.invalidateAllUserSessions).not.toHaveBeenCalled();
      expect(userRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when user not found', async () => {
      const mockQueryBuilder = createMockQueryBuilder<User>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      userRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      await expect(service.deleteAccount('nonexistent', 'password')).rejects.toThrow(
        new NotFoundException('User not found'),
      );
    });
  });

  describe('uploadAvatar', () => {
    it('should upload avatar and create media record', async () => {
      const mockUser = createMockUser({ avatar: null });
      const mockMedia = createMockMedia();
      const mockFile = {
        buffer: Buffer.from('test image'),
        originalname: 'avatar.png',
        fieldname: 'avatar',
        encoding: '7bit',
        mimetype: 'image/png',
        size: 1024,
      } as Express.Multer.File;

      userRepository.findOne!.mockResolvedValue(mockUser);
      mockMediaService.create.mockResolvedValue(mockMedia);
      userRepository.save!.mockImplementation((user) =>
        Promise.resolve({ ...user, avatar: mockMedia } as User),
      );

      const result = await service.uploadAvatar('user-1', mockFile);

      expect(mockImageService.processSquareImage).toHaveBeenCalled();
      expect(mockStorageService.uploadFile).toHaveBeenCalledWith(
        TEST_STORAGE_BUCKET,
        expect.stringMatching(/^users\/user-1\/avatar\/\d+\.webp$/),
        expect.any(Buffer),
        expect.objectContaining({ contentType: 'image/webp' }),
      );
      expect(mockMediaService.create).toHaveBeenCalled();
      expect(result.avatar).toEqual(mockMedia);
    });

    it('should delete old avatar when uploading new one', async () => {
      const oldMedia = createMockMedia({ id: 'old-media' });
      const mockUser = createMockUser({ avatar: oldMedia });
      const newMedia = createMockMedia({ id: 'new-media' });
      const mockFile = {
        buffer: Buffer.from('test image'),
        originalname: 'avatar.png',
        fieldname: 'avatar',
        encoding: '7bit',
        mimetype: 'image/png',
        size: 1024,
      } as Express.Multer.File;

      userRepository.findOne!.mockResolvedValue(mockUser);
      mockMediaService.create.mockResolvedValue(newMedia);
      userRepository.save!.mockImplementation((user) =>
        Promise.resolve({ ...user, avatar: newMedia } as User),
      );

      await service.uploadAvatar('user-1', mockFile);

      expect(mockMediaService.softDelete).toHaveBeenCalledWith('old-media');
    });
  });

  describe('deleteAvatar', () => {
    it('should delete avatar and update user', async () => {
      const mockMedia = createMockMedia();
      const mockUser = createMockUser({ avatar: mockMedia });
      const updatedUser = createMockUser({ avatar: null });

      userRepository.findOne!.mockResolvedValue(mockUser);
      userRepository.save!.mockResolvedValue(updatedUser);

      const result = await service.deleteAvatar('user-1');

      expect(mockMediaService.softDelete).toHaveBeenCalledWith(mockMedia.id);
      expect(result.avatar).toBeNull();
    });

    it('should throw NotFoundException when user has no avatar', async () => {
      const mockUser = createMockUser({ avatar: null });
      userRepository.findOne!.mockResolvedValue(mockUser);

      await expect(service.deleteAvatar('user-1')).rejects.toThrow(
        new NotFoundException('User does not have an avatar'),
      );
    });
  });
});
