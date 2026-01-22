import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Readable } from 'stream';
import { Repository } from 'typeorm';

import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { Media } from './entities/media.entity';
import { MediaUrlHolder } from './media-url.holder';

export interface CreateMediaInput {
  bucket: string;
  key: string;
  originalName: string;
  mimeType: string;
  size: number;
  etag?: string;
}

export interface CreateMediaOptions {
  bucket: string;
  key: string;
  originalName: string;
  mimeType: string;
  data: Buffer | Readable;
  size?: number;
  metadata?: Record<string, string>;
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    private readonly storageService: StorageService,
    private readonly auditService: AuditService,
  ) {}

  async create(input: CreateMediaInput): Promise<Media> {
    const existing = await this.findByBucketAndKey(input.bucket, input.key);
    if (existing) {
      throw new ConflictException(`Media already exists at ${input.bucket}/${input.key}`);
    }

    const media = this.mediaRepository.create({
      bucket: input.bucket,
      key: input.key,
      originalName: input.originalName,
      mimeType: input.mimeType,
      size: input.size,
      etag: input.etag,
    });

    const savedMedia = await this.mediaRepository.save(media);
    this.logger.debug(`Media created: ${savedMedia.id} at ${input.bucket}/${input.key}`);

    return savedMedia;
  }

  async uploadAndCreate(options: CreateMediaOptions): Promise<Media> {
    const existing = await this.findByBucketAndKey(options.bucket, options.key);
    if (existing) {
      throw new ConflictException(`Media already exists at ${options.bucket}/${options.key}`);
    }

    const uploadResult = await this.storageService.uploadFile(
      options.bucket,
      options.key,
      options.data,
      {
        contentType: options.mimeType,
        metadata: options.metadata,
        size: options.size,
      },
    );

    let size = options.size;
    if (!size) {
      const metadata = await this.storageService.getMetadata(options.bucket, options.key);
      size = metadata.size;
    }

    const media = this.mediaRepository.create({
      bucket: options.bucket,
      key: options.key,
      originalName: options.originalName,
      mimeType: options.mimeType,
      size,
      etag: uploadResult.etag,
    });

    const savedMedia = await this.mediaRepository.save(media);
    this.logger.debug(
      `Media uploaded and created: ${savedMedia.id} at ${options.bucket}/${options.key}`,
    );

    this.auditService.log({
      actorType: ActorType.SYSTEM,
      eventType: EventTypes.MEDIA.UPLOADED,
      resourceType: 'media',
      resourceId: savedMedia.id,
      status: AuditStatus.SUCCESS,
      metadata: {
        bucket: options.bucket,
        key: options.key,
        mimeType: options.mimeType,
        size,
      },
    });

    return savedMedia;
  }

  async findById(id: string): Promise<Media> {
    const media = await this.mediaRepository.findOne({ where: { id } });
    if (!media) {
      throw new NotFoundException('Media not found');
    }
    return media;
  }

  async findByIdOrNull(id: string): Promise<Media | null> {
    return this.mediaRepository.findOne({ where: { id } });
  }

  async findByBucketAndKey(bucket: string, key: string): Promise<Media | null> {
    return this.mediaRepository.findOne({
      where: { bucket, key },
    });
  }

  async findAll(bucket?: string): Promise<Media[]> {
    const query = this.mediaRepository.createQueryBuilder('media');

    if (bucket) {
      query.where('media.bucket = :bucket', { bucket });
    }

    return query.orderBy('media.createdAt', 'DESC').getMany();
  }

  async delete(id: string): Promise<void> {
    const media = await this.findById(id);

    await this.storageService.delete(media.bucket, media.key);
    await this.mediaRepository.softDelete(id);

    this.logger.debug(`Media soft deleted: ${id}`);

    this.auditService.log({
      actorType: ActorType.SYSTEM,
      eventType: EventTypes.MEDIA.DELETED,
      resourceType: 'media',
      resourceId: id,
      status: AuditStatus.SUCCESS,
      metadata: { bucket: media.bucket, key: media.key },
    });
  }

  async hardDelete(id: string): Promise<void> {
    const media = await this.findById(id);

    await this.storageService.delete(media.bucket, media.key);
    await this.mediaRepository.delete(id);

    this.logger.debug(`Media hard deleted: ${id}`);

    this.auditService.log({
      actorType: ActorType.SYSTEM,
      eventType: EventTypes.MEDIA.DELETED,
      resourceType: 'media',
      resourceId: id,
      status: AuditStatus.SUCCESS,
      metadata: { bucket: media.bucket, key: media.key, hardDelete: true },
    });
  }

  async softDelete(id: string): Promise<void> {
    const media = await this.findById(id);

    await this.mediaRepository.softDelete(id);

    this.logger.debug(`Media soft deleted (file preserved): ${id}`);

    this.auditService.log({
      actorType: ActorType.SYSTEM,
      eventType: EventTypes.MEDIA.DELETED,
      resourceType: 'media',
      resourceId: id,
      status: AuditStatus.SUCCESS,
      metadata: { bucket: media.bucket, key: media.key, preservedInStorage: true },
    });
  }

  getUrl(media: Media): string {
    return MediaUrlHolder.getUrlFromMedia(media);
  }

  async getPresignedUrl(media: Media, expirySeconds?: number): Promise<string> {
    return this.storageService.getPresignedUrl(media.bucket, media.key, expirySeconds);
  }
}
