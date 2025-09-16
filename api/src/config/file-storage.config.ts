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
          path: configService.get<string>('LOCAL_PATH')!,
          createIfNotExists: configService.get<boolean>(
            'LOCAL_CREATE_IF_NOT_EXISTS',
            true,
          ),
        },
      };

    case StorageProviderType.MINIO:
      return {
        type,
        config: {
          endPoint: configService.get<string>(
            'MINIO_ENDPOINT',
          )!,
          port: configService.get<number>('MINIO_PORT')!,
          accessKey: configService.get<string>(
            'MINIO_ROOT_USERNAME',
          )!,
          secretKey: configService.get<string>(
            'MINIO_ROOT_PASSWORD',
          )!,
          useSSL:
            configService.get<string>('MINIO_USE_SSL') ===
            'true',
          bucket: configService.get<string>('MINIO_BUCKET_NAME')!,
        },
      };
  }
});
