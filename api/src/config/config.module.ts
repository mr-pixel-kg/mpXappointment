import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import databaseConfig from '@/config/database.config';
import apiConfig from '@/config/api.config';
import { configValidate } from '@/config/config.schema';
import jwtConfig from '@/config/jwt.config';
import fileStorageConfig from '@/config/file-storage.config';

@Module({
  imports: [
    NestConfigModule.forRoot({
      validationSchema: configValidate,
      isGlobal: true,
      load: [databaseConfig, apiConfig, jwtConfig, fileStorageConfig],
      cache: true,
      envFilePath: '../.env',
    }),
  ],
})
export class ConfigModule {}
