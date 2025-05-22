import { Module } from '@nestjs/common';
import { MembersController } from './members.controller';
import { MembersService } from './members.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Membership } from '@/module/members/entities/membership.entity';
import { User } from '@/module/users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Organization, Membership, User])],
  controllers: [MembersController],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}
