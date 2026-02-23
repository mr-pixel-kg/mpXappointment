import { BadRequestException, forwardRef, Inject, Injectable } from '@nestjs/common';

import { Membership } from '../../memberships/entities/membership.entity';
import { MembershipsService } from '../../memberships/memberships.service';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/users.service';

export interface ResolvedMember {
  user: User;
  membership: Membership;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class MemberResolverService {
  constructor(
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly usersService: UsersService,
  ) {}

  async resolve(value: string, organizationId: string, fieldName: string): Promise<ResolvedMember> {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new BadRequestException(`${fieldName}: empty value`);
    }

    let user: User | null;

    if (UUID_REGEX.test(trimmed)) {
      user = await this.tryResolveByUuid(trimmed, organizationId);
    } else if (EMAIL_REGEX.test(trimmed)) {
      user = await this.usersService.findByEmail(trimmed.toLowerCase());
    } else {
      user = await this.usersService.findByUsername(trimmed);
    }

    if (!user) {
      throw new BadRequestException(`${fieldName}: user "${trimmed}" not found`);
    }

    const membership = await this.membershipsService.findByUserAndOrg(user.id, organizationId);
    if (!membership) {
      throw new BadRequestException(
        `${fieldName}: user "${trimmed}" is not a member of this organization`,
      );
    }

    return { user, membership };
  }

  async resolveMultiple(
    value: string,
    organizationId: string,
    fieldName: string,
  ): Promise<ResolvedMember[]> {
    if (!value.trim()) return [];

    const values = value
      .split(',')
      .map((v) => v.trim())
      .filter((v) => v.length > 0);

    const results: ResolvedMember[] = [];
    const seen = new Set<string>();

    for (const v of values) {
      const resolved = await this.resolve(v, organizationId, fieldName);
      if (seen.has(resolved.user.id)) {
        throw new BadRequestException(`${fieldName}: duplicate user "${v}"`);
      }
      seen.add(resolved.user.id);
      results.push(resolved);
    }

    return results;
  }

  async resolveAllMembers(organizationId: string): Promise<ResolvedMember[]> {
    const memberships = await this.membershipsService.findByOrganization(organizationId);
    return memberships.map((m) => ({ user: m.user, membership: m }));
  }

  private async tryResolveByUuid(uuid: string, organizationId: string): Promise<User | null> {
    const user = await this.usersService.findById(uuid).catch(() => null);
    if (user) return user;

    const membership = await this.membershipsService.findById(uuid);
    if (membership && membership.organization?.id === organizationId) {
      return membership.user;
    }

    return null;
  }
}
