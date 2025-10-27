import { OnModuleInit } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { Readable } from 'stream';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';
import { IFileStorageProvider } from '../interfaces/file-storage.interface';

const mkdir = promisify(fs.mkdir);
const unlink = promisify(fs.unlink);
const writeFile = promisify(fs.writeFile);
const rm = promisify(fs.rm);

export interface LocalConfig {
  path: string;
  createIfNotExists: boolean;
}

export class LocalProvider implements IFileStorageProvider, OnModuleInit {
  private readonly storagePath: string;

  constructor(
    private readonly logger: PinoLogger,
    private readonly config: LocalConfig,
  ) {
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
          this.logger.info(`Created storage directory at ${this.storagePath}`);
        } else {
          throw new Error(`Storage path ${this.storagePath} does not exist`);
        }
      } else {
        this.logger.info(
          `Using existing storage directory at ${this.storagePath}`,
        );
      }
    } catch (error) {
      this.logger.error(`Failed to initialize local storage: ${error.message}`);
      throw error;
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

      this.logger.info(`File uploaded to ${filePath}`);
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
        this.logger.info(`File deleted: ${filePath}`);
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

  async deleteDirectory(pathPrefix: string): Promise<void> {
    try {
      const fullPath = path.join(this.storagePath, pathPrefix);

      if (fs.existsSync(fullPath)) {
        await rm(fullPath, { recursive: true, force: true });
        this.logger.info(`Directory deleted: ${pathPrefix}`);
      } else {
        this.logger.warn(`Directory not found for deletion: ${pathPrefix}`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to delete directory at ${pathPrefix}: ${error.message}`,
      );
      throw error;
    }
  }
}
