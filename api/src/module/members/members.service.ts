import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Membership } from '@/module/members/entities/membership.entity';
import { User } from '@/module/users/entities/user.entity';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class MembersService {
  constructor(
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async getMembershipByUserId(
    orgId: string,
    userId: string,
  ): Promise<Membership | null> {
    return this.membershipRepository.findOne({
      where: { user: { id: userId }, organization: { id: orgId } },
    });
  }
  async createInvitation(
    organization: Organization,
    inviteeUserEmail: string,
    inviterUser: User,
  ): Promise<Membership> {
    const membership = await this.membershipRepository.findOne({
      where: {
        user: { id: inviterUser.id },
        organization: { id: organization.id },
        isActive: true,
      },
    });

    if (!membership || membership.role !== 'admin') {
      throw new ForbiddenException('Only admins can invite members');
    }

    const inviteeUser = await this.userRepo.findOne({
      where: { email: inviteeUserEmail.toLowerCase() },
    });

    if (!inviteeUser) {
      throw new NotFoundException('User with this email does not exist');
    }

    const existing = await this.membershipRepository.findOne({
      where: {
        user: { id: inviteeUser.id },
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

    const invitation = this.membershipRepository.create({
      user: inviteeUser,
      organization,
      role: 'member',
      isActive: false,
      joinedAt: null,
    });

    return await this.membershipRepository.save(invitation);
  }

  async acceptInvitation(
    organization: Organization,
    user: User,
  ): Promise<Membership> {
    const invitation = await this.membershipRepository.findOne({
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
    return await this.membershipRepository.save(invitation);
  }

  async updateMemberRole(
    organization: Organization,
    userId: string,
    role: 'member' | 'admin',
    adminId: string,
  ): Promise<Membership> {
    const membership = await this.membershipRepository.findOne({
      where: {
        user: { id: adminId },
        organization: { id: organization.id },
        role: 'admin',
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You are not part of this organization or dont have permissions',
      );
    }
    if (adminId === userId) {
      throw new ForbiddenException('You cant update yourself');
    }

    const member = await this.membershipRepository.findOne({
      where: { user: { id: userId }, organization: { id: organization.id } },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    member.role = role;
    return await this.membershipRepository.save(member);
  }

  async getOrganizationMembers(
    organization: Organization,
  ): Promise<Membership[]> {
    return this.membershipRepository.find({
      where: { organization: { id: organization.id } },
      relations: ['user'],
      order: { joinedAt: 'ASC' },
    });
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

    const membership = await this.membershipRepository.findOne({
      where: {
        user: { id: adminId },
        organization: { id: organization.id },
        role: 'admin',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only admins can remove members');
    }

    const member = await this.membershipRepository.findOne({
      where: { user: { id: userId }, organization: { id: organization.id } },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    await this.membershipRepository.remove(member);
  }
}
