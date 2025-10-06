import { Injectable } from '@nestjs/common';
import { UserSeedService } from './user/user-seed.service';
import { OrganizationSeedService } from './organization/organization-seed.service';
import { MembershipSeedService } from './membership/membership-seed.service';

@Injectable()
export class SeedRunnerService {
  constructor(
    private readonly userSeedService: UserSeedService,
    private readonly organizationSeedService: OrganizationSeedService,
    private readonly membershipSeedService: MembershipSeedService,
  ) {}

  async runAll(): Promise<void> {
    console.log('Running database seeds...');

    try {
      console.log('Seeding users...');
      await this.userSeedService.run();

      console.log('Seeding organizations...');
      await this.organizationSeedService.run();

      console.log('Seeding memberships...');
      await this.membershipSeedService.run();

      console.log('Database seeding completed.');
    } catch (error) {
      console.error('Database seeding failed:', error);
      throw error;
    }
  }
}
