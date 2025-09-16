import { ConfigService, registerAs } from '@nestjs/config';
import { StorageProviderType } from '@/file-storage/interfaces/file-storage.interface';
import { LocalConfig } from '@/file-storage/providers/local.provider';
import { MinioConfig } from '@/file-storage/providers/minio.provider';

export interface FileStorageConfig {
  type: StorageProviderType;
  config: LocalConfig | MinioConfig;
}

export default registerAs('file-storage', (): FileStorageConfig => {
  const configService = new ConfigService();
  const type = configService.get<StorageProviderType>('API_FILE_STORAGE_TYPE')!;

  switch (type) {
    case StorageProviderType.LOCAL:
      return {
        type,
        config: {
          path: configService.get<string>('API_FILE_STORAGE_LOCAL_PATH')!,
          createIfNotExists: configService.get<boolean>(
            'API_FILE_STORAGE_LOCAL_CREATE_IF_NOT_EXISTS',
            true,
          ),
        },
      };

    case StorageProviderType.MINIO:
      return {
        type,
        config: {
          endPoint: configService.get<string>(
            'API_FILE_STORAGE_MINIO_ENDPOINT',
          )!,
          port: configService.get<number>('API_FILE_STORAGE_MINIO_PORT')!,
          accessKey: configService.get<string>(
            'API_FILE_STORAGE_MINIO_ACCESS_KEY',
          )!,
          secretKey: configService.get<string>(
            'API_FILE_STORAGE_MINIO_SECRET_KEY',
          )!,
          useSSL:
            configService.get<string>('API_FILE_STORAGE_MINIO_USE_SSL') ===
            'true',
          bucket: configService.get<string>('API_FILE_STORAGE_MINIO_BUCKET')!,
        },
      };
  }
});
