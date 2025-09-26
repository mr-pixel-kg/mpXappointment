import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { UsersModule } from '@/modules/users/users.module';
import { MembershipsService } from '@/modules/memberships/memberships.service';
import { InviteToken } from '@/modules/memberships/entities/invite-token.entity';
import { MailModule } from '@/mail/mail.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, User, Membership, InviteToken]),
    UsersModule,
    MailModule,
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, MembershipsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
