import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileStorageService } from './file-storage.service';
import {
  FILE_STORAGE_PROVIDER,
  StorageProviderType,
  IFileStorageProvider,
} from './interfaces/file-storage.interface';
import {
  PROVIDER_REGISTRY,
  getRegisteredProviderTypes,
} from './provider.registry';

@Global()
@Module({
  providers: [
    {
      provide: FILE_STORAGE_PROVIDER,
      useFactory: (configService: ConfigService): IFileStorageProvider => {
        const storageType =
          configService.getOrThrow<StorageProviderType>('file-storage.type');
        const config = configService.getOrThrow('file-storage.config');

        const ProviderClass = PROVIDER_REGISTRY[storageType];
        if (!ProviderClass) {
          throw new Error(`Unsupported storage provider: ${storageType}`);
        }

        return new ProviderClass(config);
      },
      inject: [ConfigService],
    },
    FileStorageService,
  ],
  exports: [FileStorageService],
})
export class FileStorageModule {}

export { getRegisteredProviderTypes };
