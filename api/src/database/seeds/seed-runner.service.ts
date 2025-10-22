import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { UserSeedService } from './user/user-seed.service';
import { OrganizationSeedService } from './organization/organization-seed.service';
import { MembershipSeedService } from './membership/membership-seed.service';

@Injectable()
export class SeedRunnerService {
  constructor(
    @InjectPinoLogger(SeedRunnerService.name)
    private readonly logger: PinoLogger,
    private readonly userSeedService: UserSeedService,
    private readonly organizationSeedService: OrganizationSeedService,
    private readonly membershipSeedService: MembershipSeedService,
  ) {}

  async runAll(): Promise<void> {
    this.logger.info('Running database seeds...');

    try {
      this.logger.info('Seeding users...');
      await this.userSeedService.run();

      this.logger.info('Seeding organizations...');
      await this.organizationSeedService.run();

      this.logger.info('Seeding memberships...');
      await this.membershipSeedService.run();

      this.logger.info('Database seeding completed.');
    } catch (error) {
      this.logger.error('Database seeding failed:', error);
      throw error;
    }
  }
}
