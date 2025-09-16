import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Client } from 'minio';
import { Readable } from 'stream';
import Joi from 'joi';
import { IFileStorageProvider } from '../interfaces/file-storage.interface';

export interface MinioConfig {
  endPoint: string;
  port: number;
  accessKey: string;
  secretKey: string;
  useSSL: boolean;
  bucket: string;
}

@Injectable()
export class MinioProvider implements IFileStorageProvider, OnModuleInit {
  private readonly logger = new Logger(MinioProvider.name);
  private readonly minioClient: Client;
  private readonly defaultBucket: string;

  static readonly schema = Joi.object({
    MINIO_ENDPOINT: Joi.string().required(),
    MINIO_PORT: Joi.number().default(9000),
    MINIO_ROOT_USER: Joi.string().required(),
    MINIO_ROOT_PASSWORD: Joi.string().required(),
    MINIO_BUCKET_NAME: Joi.string().required(),
    MINIO_USE_SSL: Joi.boolean().default(false),
  });

  static parseConfig(env: Record<string, any>): MinioConfig {
    return {
      endPoint: env.MINIO_ENDPOINT,
      port: env.MINIO_PORT ?? 9000,
      accessKey: env.MINIO_ROOT_USER,
      secretKey: env.MINIO_ROOT_PASSWORD,
      useSSL: env.MINIO_USE_SSL ?? false,
      bucket: env.MINIO_BUCKET_NAME,
    };
  }

  constructor(private readonly config: MinioConfig) {
    this.minioClient = new Client({
      endPoint: this.config.endPoint,
      port: this.config.port,
      useSSL: this.config.useSSL,
      accessKey: this.config.accessKey,
      secretKey: this.config.secretKey,
    });
    this.defaultBucket = this.config.bucket;
  }

  async onModuleInit() {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    try {
      const exists = await this.minioClient.bucketExists(this.defaultBucket);
      if (!exists) {
        this.logger.log(`Creating bucket "${this.defaultBucket}"...`);
        await this.minioClient.makeBucket(this.defaultBucket);
        this.logger.log(`Bucket "${this.defaultBucket}" created.`);
      } else {
        this.logger.log(`Bucket "${this.defaultBucket}" already exists.`);
      }
    } catch (error) {
      this.logger.error(`Failed to initialize bucket: ${error.message}`);
      throw error;
    }
  }

  async uploadFile(
    path: string,
    file: Buffer | Readable,
    mimeType: string,
  ): Promise<string> {
    const metaData = { 'Content-Type': mimeType };
    const size = Buffer.isBuffer(file) ? file.length : -1;

    try {
      await this.minioClient.putObject(
        this.defaultBucket,
        path,
        file,
        size,
        metaData,
      );
      this.logger.log(`File uploaded to ${path}`);
      return path;
    } catch (error) {
      this.logger.error(`Failed to upload file to ${path}: ${error.message}`);
      throw error;
    }
  }

  async getFile(path: string): Promise<Readable> {
    try {
      return await this.minioClient.getObject(this.defaultBucket, path);
    } catch (error) {
      this.logger.error(
        `Failed to retrieve file from ${path}: ${error.message}`,
      );
      throw error;
    }
  }

  async deleteFile(path: string): Promise<void> {
    try {
      await this.minioClient.removeObject(this.defaultBucket, path);
      this.logger.log(`File deleted: ${path}`);
    } catch (error) {
      this.logger.error(`Failed to delete file at ${path}: ${error.message}`);
      throw error;
    }
  }
}
