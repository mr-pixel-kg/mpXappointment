import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { UsersModule } from '@/modules/users/users.module';
import { MembershipsModule } from '@/modules/memberships/memberships.module';
import {MembershipsService} from "@/modules/memberships/memberships.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, User, Membership]),
    UsersModule
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, MembershipsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
