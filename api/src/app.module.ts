import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { SeedModule } from './database/seeds/seed.module';
import { UsersModule } from '@/modules/users/users.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { OrganizationsModule } from '@/modules/organizations/organizations.module';
import { CalendarsModule } from '@/modules/calendars/calendars.module';
import { FileStorageModule } from '@/file-storage/file-storage.module';
import { MembershipsModule } from '@/modules/memberships/memberships.module';
import { TimeSegmentsModule } from './modules/time-segments/time-segments.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { NotificationSeeder } from '@/database/seeds/notification.seed';
import { ExternalModule } from './modules/external/external.module';
import { PluginModule } from '@/plugin-system';
import { KerioExchangePlugin } from '@/plugin-system/plugins/kerio-exchange';
import { I18nModule } from '@/i18n/i18n.module';
import { MailModule } from '@/mail/mail.module';
import { FormsModule } from './modules/forms/forms.module';
import { VersionMiddleware } from '@/middleware/version.middleware';
import { MetricsModule } from '@/metrics/metrics.module';
import { LoggerModule } from '@/common/logger/logger.module';
import { MediaModule } from '@/modules/media/media.module';

@Module({
  providers: [NotificationSeeder],
  imports: [
    LoggerModule,
    ConfigModule,
    DatabaseModule,
    SeedModule,
    FileStorageModule,
    MediaModule,
    I18nModule.forRoot(),
    MailModule.forRoot(),
    UsersModule,
    AuthModule,
    OrganizationsModule,
    MembershipsModule,
    CalendarsModule,
    TimeSegmentsModule,
    AppointmentsModule,
    NotificationsModule,
    MetricsModule,
    ExternalModule,
    PluginModule.forRoot({
      plugins: [KerioExchangePlugin],
    }),
    FormsModule,
  ],
  controllers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(VersionMiddleware).forRoutes('*');
  }
}
