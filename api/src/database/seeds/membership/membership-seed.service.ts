import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { MembershipStatus } from '@/modules/memberships/enums/membership-status.enum';

@Injectable()
export class MembershipSeedService {
  constructor(
    @InjectPinoLogger(MembershipSeedService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
  ) {}

  async run(): Promise<void> {
    const alice = await this.userRepository.findOne({
      where: { email: 'alice.johnson@example.com' },
    });
    const bob = await this.userRepository.findOne({
      where: { email: 'bob.smith@example.com' },
    });
    const charlie = await this.userRepository.findOne({
      where: { email: 'charlie.davis@example.com' },
    });

    const acme = await this.organizationRepository.findOne({
      where: { name: 'Acme Corporation' },
    });
    const techInnovators = await this.organizationRepository.findOne({
      where: { name: 'Tech Innovators Inc' },
    });

    if (!alice || !bob || !charlie || !acme || !techInnovators) {
      this.logger.warn(
        'Required users or organizations not found, skipping memberships...',
      );
      return;
    }

    const memberships: Partial<Membership>[] = [];

    const aliceAcmeExists = await this.membershipRepository.findOne({
      where: {
        user: { id: alice.id },
        organization: { id: acme.id },
      },
    });
    if (!aliceAcmeExists) {
      memberships.push({
        user: alice,
        organization: acme,
        role: MembershipRole.OWNER,
        status: MembershipStatus.ACTIVE,
        acceptedAt: new Date(),
      });
    }

    const bobTechExists = await this.membershipRepository.findOne({
      where: {
        user: { id: bob.id },
        organization: { id: techInnovators.id },
      },
    });
    if (!bobTechExists) {
      memberships.push({
        user: bob,
        organization: techInnovators,
        role: MembershipRole.OWNER,
        status: MembershipStatus.ACTIVE,
        acceptedAt: new Date(),
      });
    }

    const charlieAcmeExists = await this.membershipRepository.findOne({
      where: {
        user: { id: charlie.id },
        organization: { id: acme.id },
      },
    });
    if (!charlieAcmeExists) {
      memberships.push({
        user: charlie,
        organization: acme,
        role: MembershipRole.MEMBER,
        status: MembershipStatus.ACTIVE,
        invitedBy: alice,
        acceptedAt: new Date(),
      });
    }

    if (memberships.length > 0) {
      await this.membershipRepository.save(memberships);
      this.logger.info(`Created ${memberships.length} memberships`);
    } else {
      this.logger.info('All memberships already exist');
    }
  }
}
