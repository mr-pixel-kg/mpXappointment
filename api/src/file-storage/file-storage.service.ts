import { Inject, Injectable } from '@nestjs/common';
import { Readable } from 'stream';
import {
  IFileStorageProvider,
  FILE_STORAGE_PROVIDER,
} from './interfaces/file-storage.interface';

@Injectable()
export class FileStorageService implements IFileStorageProvider {
  constructor(
    @Inject(FILE_STORAGE_PROVIDER)
    private readonly provider: IFileStorageProvider,
  ) {}

  async uploadFile(
    path: string,
    file: Buffer | Readable,
    mimeType: string,
  ): Promise<string> {
    return this.provider.uploadFile(path, file, mimeType);
  }

  async getFile(path: string): Promise<Readable> {
    return this.provider.getFile(path);
  }

  async deleteFile(path: string): Promise<void> {
    return this.provider.deleteFile(path);
  }

  async deleteDirectory(pathPrefix: string): Promise<void> {
    return this.provider.deleteDirectory(pathPrefix);
  }
}
