import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserOrganization } from '@/module/members/entities/user-organization.entity';
import { User } from '@/module/users/entities/user.entity';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class MembersService {
  constructor(
    @InjectRepository(Organization)
    private readonly userOrganization: Repository<UserOrganization>,
  ) {}

  async getMembershipByUserId(
    orgId: string,
    userId: string,
  ): Promise<UserOrganization | null> {
    return this.userOrganization.findOne({
      where: { user: { id: userId }, organization: { id: orgId } },
    });
  }

  async createInvitation(
    orgId: string,
    inviteeUserId: string,
    inviterUserId: string,
  ): Promise<UserOrganization> {
    const membership = await this.userOrganization.findOne({
      where: {
        user: { id: inviterUserId },
        organization: { id: orgId },
        isActive: true,
      },
    });

    if (!membership || membership.role !== 'admin') {
      throw new ForbiddenException('Only admins can invite members');
    }

    const existing = await this.userOrganization.findOne({
      where: { user: { id: inviteeUserId }, organization: { id: orgId } },
    });

    if (existing) {
      if (existing.isActive)
        throw new ForbiddenException('User is already a member');
      else throw new ConflictException('User is already invited');
    }

    const invitation = this.userOrganization.create({
      user: { id: inviteeUserId } as User,
      organization: { id: orgId } as Organization,
      role: 'member',
      isActive: false,
      joinedAt: null,
    });

    return await this.userOrganization.save(invitation);
  }

  async acceptInvitation(
    orgId: string,
    userId: string,
  ): Promise<UserOrganization> {
    const invitation = await this.userOrganization.findOne({
      where: {
        user: { id: userId },
        organization: { id: orgId },
        isActive: false,
      },
    });

    if (!invitation) {
      throw new NotFoundException('No pending invitation found');
    }

    invitation.isActive = true;
    invitation.joinedAt = new Date();
    return await this.userOrganization.save(invitation);
  }

  async updateMemberRole(
    orgId: string,
    userId: string,
    role: 'member' | 'admin',
    adminId: string,
  ): Promise<UserOrganization> {
    const membership = await this.userOrganization.findOne({
      where: {
        user: { id: adminId },
        organization: { id: orgId },
        role: 'admin',
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not part of this organization');
    }

    const member = await this.userOrganization.findOne({
      where: { user: { id: userId }, organization: { id: orgId } },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    member.role = role;
    return await this.userOrganization.save(member);
  }

  async removeMemberFromOrganization(
    orgId: string,
    userId: string,
    adminId: string,
  ): Promise<void> {
    const membership = await this.userOrganization.findOne({
      where: {
        user: { id: adminId },
        organization: { id: orgId },
        role: 'admin',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only admins can remove members');
    }

    if (membership.organization.isOwner(userId)) {
      throw new ForbiddenException(
        'You cant leave your own organization, transfer ownership',
      );
    }

    const member = await this.userOrganization.findOne({
      where: { user: { id: userId }, organization: { id: orgId } },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    await this.userOrganization.remove(member);
  }
}
