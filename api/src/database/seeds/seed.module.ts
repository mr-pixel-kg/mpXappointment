import { Module } from '@nestjs/common';
import {
  ConfigModule as NestConfigModule,
  ConfigService,
} from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { UserSeedModule } from './user/user-seed.module';
import { OrganizationSeedModule } from './organization/organization-seed.module';
import { MembershipSeedModule } from './membership/membership-seed.module';
import { SeedRunnerService } from './seed-runner.service';
import databaseConfig from '@/config/database.config';
import apiConfig from '@/config/api.config';
import { configValidate } from '@/config/config.schema';
import jwtConfig from '@/config/jwt.config';
import sentryConfig from '@/config/sentry.config';
import fileStorageConfig from '@/config/file-storage.config';

@Module({
  imports: [
    NestConfigModule.forRoot({
      validationSchema: configValidate,
      isGlobal: true,
      load: [
        databaseConfig,
        apiConfig,
        jwtConfig,
        sentryConfig,
        fileStorageConfig,
      ],
      cache: true,
      envFilePath: '../.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [NestConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres' as const,
        host: configService.get<string>('database.host'),
        port: parseInt(
          configService.get<string>('database.port') || '5432',
          10,
        ),
        username: configService.get<string>('database.username'),
        password: configService.get<string>('database.password'),
        database: configService.get<string>('database.name'),
        synchronize: false,
        logging: configService.get<boolean>('database.logging'),
        entities: [
          join(__dirname, '..', '..', 'modules', '**', '*.entity.{ts,js}'),
        ],
      }),
      inject: [ConfigService],
    }),
    UserSeedModule,
    OrganizationSeedModule,
    MembershipSeedModule,
  ],
  providers: [SeedRunnerService],
  exports: [SeedRunnerService],
})
export class SeedModule {}
