import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Membership } from '@/module/members/entities/membership.entity';
import { OrganizationPfp } from '@/module/organizations/entities/organization-pfp.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Organization, Membership, OrganizationPfp]),
  ],
  controllers: [OrganizationsController],
  providers: [OrganizationsService],
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
