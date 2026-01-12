import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, DiscoveryModule } from '@nestjs/core';

import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { MailModule } from './modules/mail/mail.module';
import { MediaModule } from './modules/media/media.module';
import { InvitationsModule } from './modules/invitations/invitations.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { StorageModule } from './storage/storage.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    DiscoveryModule,
    ConfigModule,
    DatabaseModule,
    AuditModule,
    StorageModule,
    MediaModule,
    MailModule,
    HealthModule,
    UsersModule,
    SessionsModule,
    AuthModule,
    RbacModule,
    OrganizationsModule,
    MembershipsModule,
    InvitationsModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ClassSerializerInterceptor,
    },
  ],
})
export class AppModule {}
