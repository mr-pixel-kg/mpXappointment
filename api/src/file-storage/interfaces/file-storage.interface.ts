import { Readable } from 'stream';

export interface IFileStorageProvider {
  uploadFile(
    path: string,
    file: Buffer | Readable,
    mimeType: string,
  ): Promise<string>;

  getFile(path: string): Promise<Readable>;

  deleteFile(path: string): Promise<void>;

  deleteDirectory(pathPrefix: string): Promise<void>;

  initialize?(): Promise<void>;
}

export const FILE_STORAGE_PROVIDER = 'FILE_STORAGE_PROVIDER';

export enum StorageProviderType {
  MINIO = 'minio',
  LOCAL = 'local',
}
