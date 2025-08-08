import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { UsersModule } from '@/modules/users/users.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { OrganizationsModule } from '@/modules/organizations/organizations.module';
import { CalendarsModule } from '@/modules/calendars/calendars.module';
import { MinioModule } from '@/minio/minio.module';
import { MembershipsModule } from '@/modules/memberships/memberships.module';
import { TimeSegmentsModule } from './modules/time-segments/time-segments.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { NotificationSeeder } from '@/database/seeds/notification.seed';
import { ExternalModule } from './modules/external/external.module';
import { PluginsModule } from './plugins/plugins.module';
import { MailModule } from '@/mail/mail.module';
@Module({
  providers: [NotificationSeeder],
  imports: [
    ConfigModule,
    DatabaseModule,
    MinioModule,
    MailModule,
    UsersModule,
    AuthModule,
    OrganizationsModule,
    MembershipsModule,
    CalendarsModule,
    TimeSegmentsModule,
    AppointmentsModule,
    NotificationsModule,
    ExternalModule,
    PluginsModule,
  ],
})
export class AppModule {}
