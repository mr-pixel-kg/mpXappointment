import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MembershipSeedService } from './membership-seed.service';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Membership, User, Organization])],
  providers: [MembershipSeedService],
  exports: [MembershipSeedService],
})
export class MembershipSeedModule {}
