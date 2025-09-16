import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileStorageService } from './file-storage.service';
import {
  FILE_STORAGE_PROVIDER,
  StorageProviderType,
  IFileStorageProvider,
} from './interfaces/file-storage.interface';
import { LocalProvider, LocalConfig } from './providers/local.provider';
import { MinioProvider, MinioConfig } from './providers/minio.provider';
import { FileStorageConfig } from '@/config/file-storage.config';

function createStorageProvider(
  config: FileStorageConfig,
): IFileStorageProvider {
  switch (config.type) {
    case StorageProviderType.LOCAL:
      return new LocalProvider(config.config as LocalConfig);
    case StorageProviderType.MINIO:
      return new MinioProvider(config.config as MinioConfig);
  }
}

@Global()
@Module({
  providers: [
    {
      provide: FILE_STORAGE_PROVIDER,
      useFactory: (configService: ConfigService): IFileStorageProvider => {
        const config = configService.get<FileStorageConfig>('file-storage');
        if (!config) {
          throw new Error('File storage configuration is missing');
        }
        return createStorageProvider(config);
      },
      inject: [ConfigService],
    },
    FileStorageService,
  ],
  exports: [FileStorageService],
})
export class FileStorageModule {}
