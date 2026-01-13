import { Logger } from '@nestjs/common';
import { Client as MinioClient } from 'minio';
import type { Readable } from 'stream';

import type {
  BucketInfo,
  DeleteOptions,
  DownloadOptions,
  FileMetadata,
  ListObjectsOptions,
  ObjectInfo,
  PresignedUrlOptions,
  UploadOptions,
  UploadResult,
} from '../interfaces/storage.interface';
import { handleStorageError, isNotFoundError } from '../storage.exceptions';
import type { StorageProvider } from './storage-provider.interface';

export interface MinioProviderConfig {
  endPoint: string;
  port: number;
  useSSL: boolean;
  accessKey: string;
  secretKey: string;
}

export class MinioStorageProvider implements StorageProvider {
  private readonly logger = new Logger(MinioStorageProvider.name);
  private readonly client: MinioClient;

  constructor(config: MinioProviderConfig) {
    this.client = new MinioClient({
      endPoint: config.endPoint,
      port: config.port,
      useSSL: config.useSSL,
      accessKey: config.accessKey,
      secretKey: config.secretKey,
    });
    this.logger.debug('MinIO storage provider initialized');
  }

  async bucketExists(bucket: string): Promise<boolean> {
    try {
      return await this.client.bucketExists(bucket);
    } catch (error) {
      handleStorageError(error, `Bucket '${bucket}'`);
    }
  }

  async createBucket(bucket: string, region = 'us-east-1', publicRead = false): Promise<void> {
    try {
      const exists = await this.bucketExists(bucket);
      if (!exists) {
        await this.client.makeBucket(bucket, region);
        this.logger.debug(`Bucket created: ${bucket}`);
      }

      if (publicRead) {
        const policy = {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${bucket}/*`],
            },
          ],
        };
        await this.setBucketPolicy(bucket, JSON.stringify(policy));
      }
    } catch (error) {
      handleStorageError(error, `Bucket '${bucket}'`);
    }
  }

  async setBucketPolicy(bucket: string, policy: string): Promise<void> {
    try {
      await this.client.setBucketPolicy(bucket, policy);
      this.logger.debug(`Bucket policy set: ${bucket}`);
    } catch (error) {
      handleStorageError(error, `Bucket '${bucket}'`);
    }
  }

  async deleteBucket(bucket: string): Promise<void> {
    try {
      await this.client.removeBucket(bucket);
      this.logger.debug(`Bucket deleted: ${bucket}`);
    } catch (error) {
      handleStorageError(error, `Bucket '${bucket}'`);
    }
  }

  async listBuckets(): Promise<BucketInfo[]> {
    try {
      const buckets = await this.client.listBuckets();
      return buckets.map((b) => ({
        name: b.name,
        creationDate: b.creationDate,
      }));
    } catch (error) {
      handleStorageError(error, 'List buckets');
    }
  }

  async upload(options: UploadOptions): Promise<UploadResult> {
    const { bucket, objectName, data, size, contentType, metadata } = options;

    try {
      const metaData: Record<string, string> = {
        'Content-Type': contentType || 'application/octet-stream',
        ...metadata,
      };

      const result = await this.client.putObject(bucket, objectName, data, size, metaData);

      this.logger.debug(`File uploaded: ${bucket}/${objectName}`);

      return {
        bucket,
        objectName,
        etag: result.etag,
        versionId: result.versionId ?? undefined,
      };
    } catch (error) {
      handleStorageError(error, `File '${bucket}/${objectName}'`);
    }
  }

  async download(options: DownloadOptions): Promise<Readable> {
    const { bucket, objectName } = options;
    try {
      return await this.client.getObject(bucket, objectName);
    } catch (error) {
      handleStorageError(error, `File '${bucket}/${objectName}'`);
    }
  }

  async delete(options: DeleteOptions): Promise<void> {
    const { bucket, objectName } = options;
    try {
      await this.client.removeObject(bucket, objectName);
      this.logger.debug(`File deleted: ${bucket}/${objectName}`);
    } catch (error) {
      handleStorageError(error, `File '${bucket}/${objectName}'`);
    }
  }

  async exists(bucket: string, objectName: string): Promise<boolean> {
    try {
      await this.client.statObject(bucket, objectName);
      return true;
    } catch (error) {
      if (isNotFoundError(error)) {
        return false;
      }
      handleStorageError(error, `File '${bucket}/${objectName}'`);
    }
  }

  async getMetadata(bucket: string, objectName: string): Promise<FileMetadata> {
    try {
      const stat = await this.client.statObject(bucket, objectName);
      const metaData = stat.metaData as Record<string, string> | undefined;

      return {
        bucket,
        objectName,
        size: stat.size,
        contentType: metaData?.['content-type'] ?? 'application/octet-stream',
        etag: stat.etag,
        lastModified: stat.lastModified,
        metadata: metaData,
      };
    } catch (error) {
      handleStorageError(error, `File '${bucket}/${objectName}'`);
    }
  }

  async listObjects(options: ListObjectsOptions): Promise<ObjectInfo[]> {
    const { bucket, prefix = '', recursive = false } = options;
    const objects: ObjectInfo[] = [];

    return new Promise((resolve, reject) => {
      const stream = this.client.listObjects(bucket, prefix, recursive);

      stream.on('data', (obj) => {
        objects.push({
          name: obj.name || '',
          size: obj.size,
          etag: obj.etag,
          lastModified: obj.lastModified,
          prefix: obj.prefix,
        });
      });

      stream.on('end', () => resolve(objects));
      stream.on('error', (error) => {
        try {
          handleStorageError(error, `Bucket '${bucket}'`);
        } catch (httpError) {
          reject(httpError instanceof Error ? httpError : new Error(String(httpError)));
        }
      });
    });
  }

  async getPresignedUrl(options: PresignedUrlOptions): Promise<string> {
    const { bucket, objectName, expirySeconds = 3600 } = options;
    try {
      return await this.client.presignedGetObject(bucket, objectName, expirySeconds);
    } catch (error) {
      handleStorageError(error, `File '${bucket}/${objectName}'`);
    }
  }

  async getPresignedPutUrl(options: PresignedUrlOptions): Promise<string> {
    const { bucket, objectName, expirySeconds = 3600 } = options;
    try {
      return await this.client.presignedPutObject(bucket, objectName, expirySeconds);
    } catch (error) {
      handleStorageError(error, `File '${bucket}/${objectName}'`);
    }
  }

  async verify(): Promise<boolean> {
    try {
      await this.client.listBuckets();
      this.logger.debug('MinIO connection verified successfully');
      return true;
    } catch (error) {
      this.logger.error('MinIO connection verification failed', error);
      return false;
    }
  }
}
