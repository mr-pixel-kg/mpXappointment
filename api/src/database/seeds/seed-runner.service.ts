import { Injectable, Logger } from '@nestjs/common';
import { UserSeedService } from './user/user-seed.service';
import { OrganizationSeedService } from './organization/organization-seed.service';
import { MembershipSeedService } from './membership/membership-seed.service';

@Injectable()
export class SeedRunnerService {
  private readonly logger = new Logger(SeedRunnerService.name);

  constructor(
    private readonly userSeedService: UserSeedService,
    private readonly organizationSeedService: OrganizationSeedService,
    private readonly membershipSeedService: MembershipSeedService,
  ) {}

  async runAll(): Promise<void> {
    this.logger.log('Running database seeds...');

    try {
      this.logger.log('Seeding users...');
      await this.userSeedService.run();

      this.logger.log('Seeding organizations...');
      await this.organizationSeedService.run();

      this.logger.log('Seeding memberships...');
      await this.membershipSeedService.run();

      this.logger.log('Database seeding completed.');
    } catch (error) {
      this.logger.error('Database seeding failed:', error);
      throw error;
    }
  }
}
