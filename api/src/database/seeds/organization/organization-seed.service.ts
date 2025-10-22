import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import slugify from 'slugify';

@Injectable()
export class OrganizationSeedService {
  constructor(
    @InjectPinoLogger(OrganizationSeedService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
  ) {}

  async run(): Promise<void> {
    const organizations: Partial<Organization>[] = [];

    const fixedOrganizations = [
      {
        name: 'Acme Corporation',
        description: 'A leading provider of innovative solutions',
        color: '#3B82F6',
        plan: 'premium',
      },
      {
        name: 'Tech Innovators Inc',
        description: 'Driving the future of technology',
        color: '#10B981',
        plan: 'business',
      },
    ];

    for (const orgData of fixedOrganizations) {
      const slug = slugify(orgData.name, { lower: true, strict: true });
      const exists = await this.organizationRepository.findOne({
        where: { slug },
      });
      if (!exists) {
        organizations.push({
          ...orgData,
          slug,
          isActive: true,
        });
      }
    }

    if (organizations.length > 0) {
      await this.organizationRepository.save(organizations);
      this.logger.info(`Created ${organizations.length} organizations`);
    } else {
      this.logger.info('All organizations already exist');
    }
  }
}
