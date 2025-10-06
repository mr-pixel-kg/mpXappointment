import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { MembershipStatus } from '@/modules/memberships/enums/membership-status.enum';
import { faker } from '@faker-js/faker';

@Injectable()
export class MembershipSeedService {
  constructor(
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
  ) {}

  async run(): Promise<void> {
    const existingCount = await this.membershipRepository.count();
    if (existingCount > 0) {
      console.log('Memberships already exist, skipping...');
      return;
    }

    const users = await this.userRepository.find();
    const organizations = await this.organizationRepository.find();

    if (users.length === 0 || organizations.length === 0) {
      console.log('No users or organizations found, skipping memberships...');
      return;
    }

    const memberships: Partial<Membership>[] = [];

    const alice = users.find((u) => u.email === 'alice.johnson@example.com');
    const bob = users.find((u) => u.email === 'bob.smith@example.com');

    const acme = organizations.find((o) => o.name === 'Acme Corporation');
    const techInnovators = organizations.find(
      (o) => o.name === 'Tech Innovators Inc',
    );

    if (alice && acme) {
      memberships.push({
        user: alice,
        organization: acme,
        role: MembershipRole.OWNER,
        status: MembershipStatus.ACTIVE,
        acceptedAt: new Date(),
      });

      const memberCount = faker.number.int({ min: 4, max: 6 });
      const availableUsers = users.filter(
        (u) =>
          u.id !== alice.id &&
          u.email !== 'bob.smith@example.com' &&
          u.email !== 'admin@example.com',
      );

      for (let i = 0; i < Math.min(memberCount, availableUsers.length); i++) {
        const member = availableUsers[i];
        const role = faker.helpers.arrayElement([
          MembershipRole.ADMIN,
          MembershipRole.ADMIN,
          MembershipRole.MEMBER,
          MembershipRole.MEMBER,
          MembershipRole.MEMBER,
        ]);
        const status = faker.helpers.arrayElement([
          MembershipStatus.ACTIVE,
          MembershipStatus.ACTIVE,
          MembershipStatus.ACTIVE,
          MembershipStatus.PENDING,
        ]);

        memberships.push({
          user: member,
          organization: acme,
          role,
          status,
          invitedBy: alice,
          acceptedAt:
            status === MembershipStatus.ACTIVE ? faker.date.past() : null,
        });
      }
    }

    if (bob && techInnovators) {
      memberships.push({
        user: bob,
        organization: techInnovators,
        role: MembershipRole.OWNER,
        status: MembershipStatus.ACTIVE,
        acceptedAt: new Date(),
      });

      const memberCount = faker.number.int({ min: 3, max: 5 });
      const availableUsers = users.filter(
        (u) =>
          u.id !== bob.id &&
          u.email !== 'alice.johnson@example.com' &&
          u.email !== 'admin@example.com' &&
          !memberships.some((m) => m.user?.id === u.id),
      );

      for (let i = 0; i < Math.min(memberCount, availableUsers.length); i++) {
        const member = availableUsers[i];
        const role = faker.helpers.arrayElement([
          MembershipRole.ADMIN,
          MembershipRole.MEMBER,
          MembershipRole.MEMBER,
          MembershipRole.MEMBER,
        ]);
        const status = faker.helpers.arrayElement([
          MembershipStatus.ACTIVE,
          MembershipStatus.ACTIVE,
          MembershipStatus.ACTIVE,
          MembershipStatus.PENDING,
        ]);

        memberships.push({
          user: member,
          organization: techInnovators,
          role,
          status,
          invitedBy: bob,
          acceptedAt:
            status === MembershipStatus.ACTIVE ? faker.date.past() : null,
        });
      }
    }

    const otherOrgs = organizations.filter(
      (o) => o.id !== acme?.id && o.id !== techInnovators?.id,
    );

    for (const org of otherOrgs) {
      const memberCount = faker.number.int({ min: 1, max: 3 });
      const availableUsers = faker.helpers.shuffle(users).slice(0, memberCount);

      for (let i = 0; i < availableUsers.length; i++) {
        const member = availableUsers[i];
        const role =
          i === 0
            ? MembershipRole.OWNER
            : faker.helpers.arrayElement([
                MembershipRole.ADMIN,
                MembershipRole.MEMBER,
              ]);
        const status = faker.helpers.arrayElement([
          MembershipStatus.ACTIVE,
          MembershipStatus.ACTIVE,
          MembershipStatus.PENDING,
        ]);

        memberships.push({
          user: member,
          organization: org,
          role,
          status,
          acceptedAt:
            status === MembershipStatus.ACTIVE ? faker.date.past() : null,
        });
      }
    }

    await this.membershipRepository.save(memberships);
    console.log(`Created ${memberships.length} memberships`);
  }
}
