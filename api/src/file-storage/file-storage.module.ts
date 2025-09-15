import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FileStorageService } from './file-storage.service';
import { MinioProvider } from './providers/minio.provider';
import { FILE_STORAGE_PROVIDER } from './interfaces/file-storage.interface';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: FILE_STORAGE_PROVIDER,
      useClass: MinioProvider,
    },
    FileStorageService,
  ],
  exports: [FileStorageService],
})
export class FileStorageModule {}