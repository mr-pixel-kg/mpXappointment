import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PinoLogger } from 'nestjs-pino';
import { FileStorageService } from './file-storage.service';
import {
  FILE_STORAGE_PROVIDER,
  StorageProviderType,
  IFileStorageProvider,
} from './interfaces/file-storage.interface';
import { LocalProvider, LocalConfig } from './providers/local.provider';
import { MinioProvider, MinioConfig } from './providers/minio.provider';
import { FileStorageConfig } from '@/config/file-storage.config';

const LOCAL_PROVIDER = 'LOCAL_PROVIDER';
const MINIO_PROVIDER = 'MINIO_PROVIDER';

@Global()
@Module({
  providers: [
    {
      provide: LOCAL_PROVIDER,
      useFactory: (
        logger: PinoLogger,
        configService: ConfigService,
      ): LocalProvider | null => {
        const config = configService.get<FileStorageConfig>('file-storage');
        if (!config || config.type !== StorageProviderType.LOCAL) {
          return null;
        }
        logger.setContext(LocalProvider.name);
        return new LocalProvider(logger, config.config as LocalConfig);
      },
      inject: [PinoLogger, ConfigService],
    },
    {
      provide: MINIO_PROVIDER,
      useFactory: (
        logger: PinoLogger,
        configService: ConfigService,
      ): MinioProvider | null => {
        const config = configService.get<FileStorageConfig>('file-storage');
        if (!config || config.type !== StorageProviderType.MINIO) {
          return null;
        }
        logger.setContext(MinioProvider.name);
        return new MinioProvider(logger, config.config as MinioConfig);
      },
      inject: [PinoLogger, ConfigService],
    },
    {
      provide: FILE_STORAGE_PROVIDER,
      useFactory: (
        configService: ConfigService,
        localProvider: LocalProvider,
        minioProvider: MinioProvider,
      ): IFileStorageProvider => {
        const config = configService.get<FileStorageConfig>('file-storage');
        if (!config) {
          throw new Error('File storage configuration is missing');
        }

        switch (config.type) {
          case StorageProviderType.LOCAL:
            if (!localProvider) {
              throw new Error('Local provider not initialized');
            }
            return localProvider;
          case StorageProviderType.MINIO:
            if (!minioProvider) {
              throw new Error('Minio provider not initialized');
            }
            return minioProvider;
        }
      },
      inject: [ConfigService, LOCAL_PROVIDER, MINIO_PROVIDER],
    },
    FileStorageService,
  ],
  exports: [FileStorageService],
})
export class FileStorageModule {}
