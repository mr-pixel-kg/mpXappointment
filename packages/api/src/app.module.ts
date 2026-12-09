import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, DiscoveryModule } from '@nestjs/core';
import { AcceptLanguageResolver, HeaderResolver, I18nModule, QueryResolver } from 'nestjs-i18n';
import * as path from 'path';

import { AppController } from './app.controller';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

import { ApiKeysModule } from './modules/api-keys/api-keys.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { AuditModule } from './modules/audit/audit.module';
import { BookingLinkPresetsModule } from './modules/booking-link-presets/booking-link-presets.module';
import { GroupBookingLinksModule } from './modules/group-booking-links/group-booking-links.module';
import { MailTemplatesModule } from './modules/mail-templates/mail-templates.module';
import { BookingRegistryModule } from './modules/booking-registry/booking-registry.module';
import { AuthModule } from './modules/auth/auth.module';
import { CalendarAvailabilityModule } from './modules/calendar-availability/calendar-availability.module';
import { CalendarsModule } from './modules/calendars/calendars.module';
import { FormsModule } from './modules/forms/forms.module';
import { TagsModule } from './modules/tags/tags.module';
import { BulkModule } from './modules/bulk/bulk.module';
import { PluginsModule } from './modules/plugins/plugins.module';
import { RedirectsModule } from './modules/redirects/redirects.module';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { QueueModule } from './queue/queue.module';
import { HealthModule } from './health/health.module';
import { MailModule } from './modules/mail/mail.module';
import { MediaModule } from './modules/media/media.module';
import { InvitationsModule } from './modules/invitations/invitations.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { StatusModule } from './modules/status/status.module';
import { StorageModule } from './storage/storage.module';

import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    DiscoveryModule,
    ConfigModule,
    DatabaseModule,
    RedisModule,
    QueueModule,
    I18nModule.forRoot({
      fallbackLanguage: 'de',
      loaderOptions: {
        path: path.join(__dirname, '../i18n/'),
        watch: process.env.NODE_ENV !== 'production',
      },
      resolvers: [
        new HeaderResolver(['x-lang', 'x-language']),
        AcceptLanguageResolver,
        new QueryResolver(['lang']),
      ],
      ...(process.env.NODE_ENV !== 'production' && {
        typesOutputPath: path.join(__dirname, '../../src/generated/i18n.generated.ts'),
      }),
    }),
    AuditModule,
    StorageModule,
    MediaModule,
    MailModule,
    HealthModule,
    UsersModule,
    SessionsModule,
    AuthModule,
    ApiKeysModule,
    RbacModule,
    OrganizationsModule,
    MembershipsModule,
    InvitationsModule,
    CalendarsModule,
    CalendarAvailabilityModule,
    FormsModule,
    TagsModule,
    AppointmentsModule,
    BookingLinkPresetsModule,
    GroupBookingLinksModule,
    PluginsModule,
    RedirectsModule,
    BulkModule,
    StatusModule,
    BookingRegistryModule,
    MailTemplatesModule,
  ],
  controllers: [AppController],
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
