import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrganizationSeedService } from './organization-seed.service';
import { Organization } from '@/modules/organizations/entities/organization.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Organization])],
  providers: [OrganizationSeedService],
  exports: [OrganizationSeedService],
})
export class OrganizationSeedModule {}
