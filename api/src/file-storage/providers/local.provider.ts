import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Readable } from 'stream';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';
import Joi from 'joi';
import { IFileStorageProvider } from '../interfaces/file-storage.interface';

const mkdir = promisify(fs.mkdir);
const unlink = promisify(fs.unlink);
const writeFile = promisify(fs.writeFile);

export interface LocalConfig {
  path: string;
  createIfNotExists: boolean;
}

@Injectable()
export class LocalProvider implements IFileStorageProvider, OnModuleInit {
  private readonly logger = new Logger(LocalProvider.name);
  private readonly storagePath: string;

  static readonly schema = Joi.object({
    LOCAL_STORAGE_PATH: Joi.string().default('./uploads'),
    LOCAL_CREATE_PATH_IF_NOT_EXISTS: Joi.boolean().default(true),
  });

  static parseConfig(env: Record<string, any>): LocalConfig {
    return {
      path: env.LOCAL_STORAGE_PATH ?? './uploads',
      createIfNotExists: env.LOCAL_CREATE_PATH_IF_NOT_EXISTS ?? true,
    };
  }

  constructor(private readonly config: LocalConfig) {
    this.storagePath = path.resolve(this.config.path);
  }

  async onModuleInit() {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    try {
      if (!fs.existsSync(this.storagePath)) {
        if (this.config.createIfNotExists) {
          await mkdir(this.storagePath, { recursive: true });
          this.logger.log(`Created storage directory at ${this.storagePath}`);
        } else {
          throw new Error(`Storage path ${this.storagePath} does not exist`);
        }
      } else {
        this.logger.log(
          `Using existing storage directory at ${this.storagePath}`,
        );
      }
    } catch (error) {
      this.logger.error(`Failed to initialize local storage: ${error.message}`);
    }
  }

  async uploadFile(
    filePath: string,
    file: Buffer | Readable,
    _mimeType: string,
  ): Promise<string> {
    try {
      const fullPath = path.join(this.storagePath, filePath);
      const directory = path.dirname(fullPath);

      if (!fs.existsSync(directory)) {
        await mkdir(directory, { recursive: true });
      }

      if (Buffer.isBuffer(file)) {
        await writeFile(fullPath, file);
      } else {
        const writeStream = fs.createWriteStream(fullPath);
        await new Promise<void>((resolve, reject) => {
          file
            .pipe(writeStream)
            .on('finish', () => resolve())
            .on('error', reject);
        });
      }

      this.logger.log(`File uploaded to ${filePath}`);
      return filePath;
    } catch (error) {
      this.logger.error(
        `Failed to upload file to ${filePath}: ${error.message}`,
      );
      throw error;
    }
  }

  async getFile(filePath: string): Promise<Readable> {
    const fullPath = path.join(this.storagePath, filePath);

    await fs.promises.access(fullPath).catch(() => {
      throw new Error(`File not found: ${filePath}`);
    });

    try {
      return fs.createReadStream(fullPath);
    } catch (error) {
      this.logger.error(
        `Failed to retrieve file from ${filePath}: ${error.message}`,
      );
      throw error;
    }
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      const fullPath = path.join(this.storagePath, filePath);

      if (fs.existsSync(fullPath)) {
        await unlink(fullPath);
        this.logger.log(`File deleted: ${filePath}`);
      } else {
        this.logger.warn(`File not found for deletion: ${filePath}`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to delete file at ${filePath}: ${error.message}`,
      );
      throw error;
    }
  }
}
