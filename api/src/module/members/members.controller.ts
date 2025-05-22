import {
  Controller,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseUUIDPipe,
  Get,
} from '@nestjs/common';
import { MembersService } from './members.service';
import { UpdateMemberRoleDto } from '../organizations/dto/update-member-role.dto';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import { Role, User } from '../users/entities/user.entity';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { InviteMemberDto } from '@/module/members/dto/invite-member.dto';

@Controller('organizations/:orgId/members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', membershipRequired: true }],
  )
  async getMembers(
    @Resource('organization') organization: Organization,
    @GetUser() user: User,
  ) {
    const members =
      await this.membersService.getOrganizationMembers(organization);
    return members.map((member) => ({
      id: member.user.id,
      firstName: member.user.firstName,
      lastName: member.user.lastName,
      email: member.user.email,
      role: member.role,
      joinedAt: member.joinedAt,
      pfp: member.user.pfp,
    }));
  }

  @Post('accept')
  @Auth([Role.User], [{ param: 'orgId', type: 'organization' }])
  async acceptInvitation(
    @Resource('organization') organization: Organization,
    @GetUser() user: User,
  ) {
    return this.membersService.acceptInvitation(organization, user);
  }

  @Post()
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', ownershipRequired: true }],
  )
  async inviteMember(
    @Resource('organization') organization: Organization,
    @Body() body: InviteMemberDto,
    @GetUser() user: User,
  ) {
    const invitation = await this.membersService.createInvitation(
      organization,
      body.email,
      user,
    );
    return {
      message: 'User invitation created successfully',
      id: invitation.user.id,
      organizationId: invitation.organization.id,
      role: invitation.role,
    };
  }

  @Patch(':userId')
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', ownershipRequired: true }],
  )
  async updateMemberRole(
    @Resource('organization') organization: Organization,
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body() dto: UpdateMemberRoleDto,
    @GetUser() user: User,
  ) {
    return this.membersService.updateMemberRole(
      organization,
      userId,
      dto.role,
      user.id,
    );
  }

  @Delete(':userId')
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', ownershipRequired: true }],
  )
  async removeMember(
    @Resource('organization') organization: Organization,
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @GetUser() user: User,
  ) {
    return this.membersService.removeMemberFromOrganization(
      organization,
      userId,
      user.id,
    );
  }
}
