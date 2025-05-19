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
    @InjectRepository(UserOrganization)
    private readonly userOrganizationRepository: Repository<UserOrganization>,
  ) {}

  async getMembershipByUserId(
    orgId: string,
    userId: string,
  ): Promise<UserOrganization | null> {
    return this.userOrganizationRepository.findOne({
      where: { user: { id: userId }, organization: { id: orgId } },
    });
  }
  async createInvitation(
    organization: Organization,
    inviteeUserId: string,
    inviterUser: User,
  ): Promise<UserOrganization> {
    const membership = await this.userOrganizationRepository.findOne({
      where: {
        user: { id: inviterUser.id },
        organization: { id: organization.id },
        isActive: true,
      },
    });

    if (!membership || membership.role !== 'admin') {
      throw new ForbiddenException('Only admins can invite members');
    }

    const existing = await this.userOrganizationRepository.findOne({
      where: {
        user: { id: inviteeUserId },
        organization: { id: organization.id },
      },
    });

    if (existing) {
      if (existing.isActive) {
        throw new ForbiddenException('User is already a member');
      } else {
        throw new ConflictException('User already has a pending invitation');
      }
    }

    const invitation = this.userOrganizationRepository.create({
      user: { id: inviteeUserId } as User,
      organization,
      role: 'member',
      isActive: false,
      joinedAt: null,
    });

    return await this.userOrganizationRepository.save(invitation);
  }

  async acceptInvitation(
    organization: Organization,
    user: User,
  ): Promise<UserOrganization> {
    const invitation = await this.userOrganizationRepository.findOne({
      where: {
        user: { id: user.id },
        organization: { id: organization.id },
        isActive: false,
      },
      relations: ['user', 'organization'],
    });

    if (!invitation) {
      throw new NotFoundException('No pending invitation found');
    }

    invitation.isActive = true;
    invitation.joinedAt = new Date();
    return await this.userOrganizationRepository.save(invitation);
  }

  async updateMemberRole(
    organization: Organization,
    userId: string,
    role: 'member' | 'admin',
    adminId: string,
  ): Promise<UserOrganization> {
    const membership = await this.userOrganizationRepository.findOne({
      where: {
        user: { id: adminId },
        organization,
        role: 'admin',
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not part of this organization');
    }

    const member = await this.userOrganizationRepository.findOne({
      where: { user: { id: userId }, organization },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    member.role = role;
    return await this.userOrganizationRepository.save(member);
  }

  async removeMemberFromOrganization(
    organization: Organization,
    userId: string,
    adminId: string,
  ): Promise<void> {
    if (userId === adminId) {
      throw new ConflictException(
        'You cant remove yourself from this organization',
      );
    }

    const membership = await this.userOrganizationRepository.findOne({
      where: {
        user: { id: adminId },
        organization: { id: organization.id },
        role: 'admin',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only admins can remove members');
    }

    const member = await this.userOrganizationRepository.findOne({
      where: { user: { id: userId }, organization: { id: organization.id } },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    await this.userOrganizationRepository.remove(member);
  }
}
