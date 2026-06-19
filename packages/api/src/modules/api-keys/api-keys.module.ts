import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrganizationQuota } from '../organizations/entities/organization-quota.entity';
import { UsersModule } from '../users/users.module';
import { ApiKeysController } from './api-keys.controller';
import { ApiKeysService } from './api-keys.service';
import { ApiKey } from './entities/api-key.entity';
import { CombinedAuthGuard } from './guards/combined-auth.guard';

@Module({
  imports: [TypeOrmModule.forFeature([ApiKey, OrganizationQuota]), UsersModule],
  controllers: [ApiKeysController],
  providers: [
    ApiKeysService,
    {
      provide: APP_GUARD,
      useClass: CombinedAuthGuard,
    },
  ],
  exports: [ApiKeysService],
})
export class ApiKeysModule {}
