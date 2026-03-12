import { Global, Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';

import { StorageConfig, StorageProvider } from '../config/storage.config';
import { Media } from '../modules/media/entities/media.entity';
import { STORAGE_PROVIDER_TOKEN } from './constants/storage.constants';
import { AvatarValidationPipe, LogoValidationPipe } from './file-validation.pipe';
import { ImageService } from './image.service';
import { LocalStorageProvider } from './providers/local.provider';
import { MinioStorageProvider } from './providers/minio.provider';
import type { StorageProvider as IStorageProvider } from './providers/storage-provider.interface';
import { StorageController } from './storage.controller';
import { StorageService } from './storage.service';

export function createStorageProvider(configService: ConfigService): IStorageProvider {
  const logger = new Logger('StorageProviderFactory');
  const storageConfig = configService.getOrThrow<StorageConfig>('storage');

  if (storageConfig.API_STORAGE_PROVIDER === StorageProvider.Local) {
    const basePath = storageConfig.API_STORAGE_LOCAL_PATH || join(process.cwd(), '.storage');

    logger.debug(`Initializing local storage provider at ${basePath}`);

    return new LocalStorageProvider({
      basePath,
      baseUrl: storageConfig.API_STORAGE_LOCAL_BASE_URL,
    });
  }

  logger.debug('Initializing MinIO storage provider');

  return new MinioStorageProvider({
    endPoint: storageConfig.API_MINIO_HOST,
    port: storageConfig.API_MINIO_PORT,
    useSSL: storageConfig.API_MINIO_USE_SSL,
    accessKey: storageConfig.API_MINIO_USER,
    secretKey: storageConfig.API_MINIO_PASSWORD,
  });
}

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Media])],
  controllers: [StorageController],
  providers: [
    {
      provide: STORAGE_PROVIDER_TOKEN,
      useFactory: createStorageProvider,
      inject: [ConfigService],
    },
    StorageService,
    ImageService,
    AvatarValidationPipe,
    LogoValidationPipe,
  ],
  exports: [StorageService, ImageService, AvatarValidationPipe, LogoValidationPipe],
})
export class StorageModule implements OnModuleInit {
  private readonly logger = new Logger(StorageModule.name);

  constructor(
    private readonly storageService: StorageService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    const verified = await this.storageService.verifyConnection();
    if (verified) {
      this.logger.debug('Storage module initialized successfully');

      const storageConfig = this.configService.getOrThrow<StorageConfig>('storage');
      const bucket = storageConfig.API_STORAGE_BUCKET;
      await this.storageService.ensureBucket(bucket, true);
      this.logger.debug(`Ensured storage bucket exists: ${bucket}`);
    } else {
      this.logger.warn('Storage connection verification failed');
    }
  }
}
