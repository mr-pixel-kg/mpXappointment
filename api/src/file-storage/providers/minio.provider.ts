import { OnModuleInit } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { Client } from 'minio';
import { Readable } from 'stream';
import { IFileStorageProvider } from '../interfaces/file-storage.interface';

export interface MinioConfig {
  endPoint: string;
  port: number;
  accessKey: string;
  secretKey: string;
  useSSL: boolean;
  bucket: string;
}

export class MinioProvider implements IFileStorageProvider, OnModuleInit {
  private readonly minioClient: Client;
  private readonly defaultBucket: string;

  constructor(
    private readonly logger: PinoLogger,
    private readonly config: MinioConfig,
  ) {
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
        this.logger.info(`Creating bucket "${this.defaultBucket}"...`);
        await this.minioClient.makeBucket(this.defaultBucket);
        this.logger.info(`Bucket "${this.defaultBucket}" created.`);
      } else {
        this.logger.info(`Bucket "${this.defaultBucket}" already exists.`);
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
      this.logger.info(`File uploaded to ${path}`);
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
      this.logger.info(`File deleted: ${path}`);
    } catch (error) {
      this.logger.error(`Failed to delete file at ${path}: ${error.message}`);
      throw error;
    }
  }

  async deleteDirectory(pathPrefix: string): Promise<void> {
    try {
      const objectsList: string[] = [];
      const objectsStream = this.minioClient.listObjects(
        this.defaultBucket,
        pathPrefix,
        true,
      );

      for await (const obj of objectsStream) {
        if (obj.name) {
          objectsList.push(obj.name);
        }
      }

      if (objectsList.length > 0) {
        await this.minioClient.removeObjects(this.defaultBucket, objectsList);
        this.logger.info(
          `Deleted ${objectsList.length} objects with prefix: ${pathPrefix}`,
        );
      } else {
        this.logger.info(`No objects found with prefix: ${pathPrefix}`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to delete directory at ${pathPrefix}: ${error.message}`,
      );
      throw error;
    }
  }
}
