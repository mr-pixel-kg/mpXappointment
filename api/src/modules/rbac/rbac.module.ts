import { forwardRef, Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { UsersModule } from '../users/users.module';
import { RbacGuard } from './guards/rbac.guard';
import { RbacService } from './rbac.service';

@Global()
@Module({
  imports: [forwardRef(() => UsersModule)],
  providers: [
    RbacService,
    {
      provide: APP_GUARD,
      useClass: RbacGuard,
    },
  ],
  exports: [RbacService],
})
export class RbacModule {}
