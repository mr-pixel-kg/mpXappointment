import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Client } from 'minio';
import { Readable } from 'stream';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MinioService implements OnModuleInit {
  private readonly logger = new Logger(MinioService.name);
  private readonly defaultBucket: string;

  constructor(
    @Inject('MINIO_CLIENT') private readonly minioClient: Client,
    private readonly configService: ConfigService,
  ) {
    this.defaultBucket = this.configService.getOrThrow<string>('minio.bucket');
  }

  async onModuleInit() {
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
