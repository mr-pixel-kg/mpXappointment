import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { UserOrganization } from '@/module/organizations/entities/user-organization.entity';
import { UsersModule } from '@/module/users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Organization, UserOrganization]),
    UsersModule,
  ],
  controllers: [OrganizationsController],
  providers: [OrganizationsService],
})
export class OrganizationsModule {}
