import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { UserSeedService } from './user/user-seed.service';
import { OrganizationSeedService } from './organization/organization-seed.service';
import { MembershipSeedService } from './membership/membership-seed.service';

const runSeed = async () => {
  const app = await NestFactory.create(SeedModule, {
    logger: ['error', 'warn', 'log'],
  });

  console.log('Starting database seeding...');

  try {
    console.log('Seeding users...');
    await app.get(UserSeedService).run();

    console.log('Seeding organizations...');
    await app.get(OrganizationSeedService).run();

    console.log('Seeding memberships...');
    await app.get(MembershipSeedService).run();

    console.log('Database seeding completed successfully.');
  } catch (error) {
    console.error('Seeding failed:', error);
    throw error;
  } finally {
    await app.close();
  }
};

void runSeed();
