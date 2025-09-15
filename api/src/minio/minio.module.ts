import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MinioService } from './minio.service';
import { Client } from 'minio';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'MINIO_CLIENT',
      useFactory: (configService: ConfigService) => {
        configService.get('minio');
        return new Client({
          endPoint: configService.getOrThrow<string>('minio.endPoint'),
          port: configService.get<number>('minio.port'),
          useSSL: configService.get<boolean>('minio.useSSL'),
          accessKey: configService.get<string>('minio.rootUser'),
          secretKey: configService.get<string>('minio.rootPassword'),
        });
      },
      inject: [ConfigService],
    },
    MinioService,
  ],
  exports: [MinioService],
})
export class MinioModule {}
