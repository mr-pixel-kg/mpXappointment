import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  createMockQueryBuilder,
  createMockRepository,
  type MockRepository,
} from '../../test/mocks';
import { createMockMedia, resetMediaFactory } from '../../test/factories';
import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { Media } from './entities/media.entity';
import { MediaService } from './media.service';

describe('MediaService', () => {
  let service: MediaService;
  let mediaRepository: MockRepository<Media>;
  let mockStorageService: jest.Mocked<StorageService>;
  let mockAuditService: jest.Mocked<AuditService>;

  beforeEach(async () => {
    resetMediaFactory();

    mediaRepository = createMockRepository<Media>();
    mockStorageService = {
      uploadFile: jest.fn().mockResolvedValue({ etag: 'test-etag' }),
      delete: jest.fn().mockResolvedValue(undefined),
      getMetadata: jest.fn().mockResolvedValue({ size: 1024 }),
      getPresignedUrl: jest.fn().mockResolvedValue('https://storage.test/url'),
    } as unknown as jest.Mocked<StorageService>;
    mockAuditService = {
      log: jest.fn(),
      logSync: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaService,
        { provide: getRepositoryToken(Media), useValue: mediaRepository },
        { provide: StorageService, useValue: mockStorageService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<MediaService>(MediaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createInput = {
      bucket: 'avatars',
      key: 'user-1/avatar.webp',
      originalName: 'avatar.png',
      mimeType: 'image/webp',
      size: 1024,
      etag: 'test-etag',
    };

    it('should create media record', async () => {
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(null);
      mediaRepository.create!.mockReturnValue(mockMedia);
      mediaRepository.save!.mockResolvedValue(mockMedia);

      const result = await service.create(createInput);

      expect(result).toEqual(mockMedia);
      expect(mediaRepository.create).toHaveBeenCalledWith({
        bucket: 'avatars',
        key: 'user-1/avatar.webp',
        originalName: 'avatar.png',
        mimeType: 'image/webp',
        size: 1024,
        etag: 'test-etag',
      });
    });

    it('should throw ConflictException when media already exists', async () => {
      const existingMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(existingMedia);

      await expect(service.create(createInput)).rejects.toThrow(
        new ConflictException('Media already exists at avatars/user-1/avatar.webp'),
      );
    });

    it('should check for existing media before creating', async () => {
      mediaRepository.findOne!.mockResolvedValue(null);
      mediaRepository.create!.mockReturnValue(createMockMedia());
      mediaRepository.save!.mockResolvedValue(createMockMedia());

      await service.create(createInput);

      expect(mediaRepository.findOne).toHaveBeenCalledWith({
        where: { bucket: 'avatars', key: 'user-1/avatar.webp' },
      });
    });
  });

  describe('uploadAndCreate', () => {
    const uploadOptions = {
      bucket: 'avatars',
      key: 'user-1/avatar.webp',
      originalName: 'avatar.png',
      mimeType: 'image/webp',
      data: Buffer.from('test image'),
      size: 1024,
    };

    it('should upload to storage and create media record', async () => {
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(null);
      mediaRepository.create!.mockReturnValue(mockMedia);
      mediaRepository.save!.mockResolvedValue(mockMedia);

      const result = await service.uploadAndCreate(uploadOptions);

      expect(mockStorageService.uploadFile).toHaveBeenCalledWith(
        'avatars',
        'user-1/avatar.webp',
        uploadOptions.data,
        expect.objectContaining({
          contentType: 'image/webp',
        }),
      );
      expect(result).toEqual(mockMedia);
    });

    it('should throw ConflictException when media already exists', async () => {
      const existingMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(existingMedia);

      await expect(service.uploadAndCreate(uploadOptions)).rejects.toThrow(ConflictException);
      expect(mockStorageService.uploadFile).not.toHaveBeenCalled();
    });

    it('should get size from metadata when not provided', async () => {
      const optionsWithoutSize = {
        bucket: 'avatars',
        key: 'user-1/avatar.webp',
        originalName: 'avatar.png',
        mimeType: 'image/webp',
        data: Buffer.from('test'),
      };
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(null);
      mediaRepository.create!.mockReturnValue(mockMedia);
      mediaRepository.save!.mockResolvedValue(mockMedia);
      mockStorageService.getMetadata.mockResolvedValue({ size: 2048 } as never);

      await service.uploadAndCreate(optionsWithoutSize);

      expect(mockStorageService.getMetadata).toHaveBeenCalled();
      expect(mediaRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          size: 2048,
        }),
      );
    });
  });

  describe('findById', () => {
    it('should return media when found', async () => {
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(mockMedia);

      const result = await service.findById('media-1');

      expect(result).toEqual(mockMedia);
      expect(mediaRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'media-1' },
      });
    });

    it('should throw NotFoundException when not found', async () => {
      mediaRepository.findOne!.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        new NotFoundException('Media not found'),
      );
    });
  });

  describe('findByIdOrNull', () => {
    it('should return media when found', async () => {
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(mockMedia);

      const result = await service.findByIdOrNull('media-1');

      expect(result).toEqual(mockMedia);
    });

    it('should return null when not found', async () => {
      mediaRepository.findOne!.mockResolvedValue(null);

      const result = await service.findByIdOrNull('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findByBucketAndKey', () => {
    it('should return media when found', async () => {
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(mockMedia);

      const result = await service.findByBucketAndKey('avatars', 'user-1/avatar.webp');

      expect(result).toEqual(mockMedia);
      expect(mediaRepository.findOne).toHaveBeenCalledWith({
        where: { bucket: 'avatars', key: 'user-1/avatar.webp' },
      });
    });

    it('should return null when not found', async () => {
      mediaRepository.findOne!.mockResolvedValue(null);

      const result = await service.findByBucketAndKey('avatars', 'nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all media', async () => {
      const mockMedia = [createMockMedia(), createMockMedia()];
      const mockQueryBuilder = createMockQueryBuilder<Media>();
      mockQueryBuilder.getMany!.mockResolvedValue(mockMedia);
      mediaRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      const result = await service.findAll();

      expect(result).toEqual(mockMedia);
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('media.createdAt', 'DESC');
    });

    it('should filter by bucket when provided', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Media>();
      mockQueryBuilder.getMany!.mockResolvedValue([]);
      mediaRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      await service.findAll('avatars');

      expect(mockQueryBuilder.where).toHaveBeenCalledWith('media.bucket = :bucket', {
        bucket: 'avatars',
      });
    });

    it('should not filter by bucket when not provided', async () => {
      const mockQueryBuilder = createMockQueryBuilder<Media>();
      mockQueryBuilder.getMany!.mockResolvedValue([]);
      mediaRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder as never);

      await service.findAll();

      expect(mockQueryBuilder.where).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should soft delete media and remove from storage', async () => {
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(mockMedia);
      mediaRepository.softDelete!.mockResolvedValue({ affected: 1 } as never);

      await service.delete('media-1');

      expect(mockStorageService.delete).toHaveBeenCalledWith(mockMedia.bucket, mockMedia.key);
      expect(mediaRepository.softDelete).toHaveBeenCalledWith('media-1');
    });

    it('should throw NotFoundException when media not found', async () => {
      mediaRepository.findOne!.mockResolvedValue(null);

      await expect(service.delete('nonexistent')).rejects.toThrow(NotFoundException);
      expect(mockStorageService.delete).not.toHaveBeenCalled();
    });
  });

  describe('hardDelete', () => {
    it('should permanently delete media and remove from storage', async () => {
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(mockMedia);
      mediaRepository.delete!.mockResolvedValue({ affected: 1 } as never);

      await service.hardDelete('media-1');

      expect(mockStorageService.delete).toHaveBeenCalledWith(mockMedia.bucket, mockMedia.key);
      expect(mediaRepository.delete).toHaveBeenCalledWith('media-1');
    });

    it('should throw NotFoundException when media not found', async () => {
      mediaRepository.findOne!.mockResolvedValue(null);

      await expect(service.hardDelete('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getUrl', () => {
    it('should return URL from MediaUrlHolder', () => {
      const mockMedia = createMockMedia({
        bucket: 'avatars',
        key: 'test.webp',
      });

      const result = service.getUrl(mockMedia);

      expect(result).toBeDefined();
    });
  });

  describe('softDelete', () => {
    it('should soft delete media record without removing from storage', async () => {
      const mockMedia = createMockMedia();
      mediaRepository.findOne!.mockResolvedValue(mockMedia);
      mediaRepository.softDelete!.mockResolvedValue({ affected: 1 } as never);

      await service.softDelete('media-1');

      expect(mediaRepository.softDelete).toHaveBeenCalledWith('media-1');
      expect(mockStorageService.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when media not found', async () => {
      mediaRepository.findOne!.mockResolvedValue(null);

      await expect(service.softDelete('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPresignedUrl', () => {
    it('should return presigned URL with default expiry', async () => {
      const mockMedia = createMockMedia({
        bucket: 'avatars',
        key: 'test.webp',
      });

      const result = await service.getPresignedUrl(mockMedia);

      expect(result).toBe('https://storage.test/url');
      expect(mockStorageService.getPresignedUrl).toHaveBeenCalledWith(
        'avatars',
        'test.webp',
        undefined,
      );
    });

    it('should return presigned URL with custom expiry', async () => {
      const mockMedia = createMockMedia();

      await service.getPresignedUrl(mockMedia, 7200);

      expect(mockStorageService.getPresignedUrl).toHaveBeenCalledWith(
        mockMedia.bucket,
        mockMedia.key,
        7200,
      );
    });
  });
});
