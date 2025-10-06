import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { faker } from '@faker-js/faker';
import slugify from 'slugify';

@Injectable()
export class OrganizationSeedService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
  ) {}

  async run(): Promise<void> {
    const existingCount = await this.organizationRepository.count();
    if (existingCount > 0) {
      console.log('Organizations already exist, skipping...');
      return;
    }

    const organizations: Partial<Organization>[] = [];

    const acmeName = 'Acme Corporation';
    organizations.push({
      name: acmeName,
      slug: slugify(acmeName, { lower: true, strict: true }),
      description: 'A leading provider of innovative solutions',
      isActive: true,
      color: '#3B82F6',
      plan: 'premium',
    });

    const techName = 'Tech Innovators Inc';
    organizations.push({
      name: techName,
      slug: slugify(techName, { lower: true, strict: true }),
      description: 'Driving the future of technology',
      isActive: true,
      color: '#10B981',
      plan: 'business',
    });

    for (let i = 0; i < 5; i++) {
      const name = faker.company.name();
      organizations.push({
        name,
        slug: slugify(name, { lower: true, strict: true }),
        description: faker.company.catchPhrase(),
        isActive: faker.datatype.boolean(0.9),
        color: faker.color.rgb({ format: 'hex' }),
        plan: faker.helpers.arrayElement([
          'free',
          'basic',
          'business',
          'premium',
        ]),
      });
    }

    await this.organizationRepository.save(organizations);
    console.log(`Created ${organizations.length} organizations`);
  }
}
