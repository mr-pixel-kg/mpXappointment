import {
  Controller,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseUUIDPipe,
} from '@nestjs/common';
import { MembersService } from './members.service';
import { UpdateMemberRoleDto } from '../organizations/dto/update-member-role.dto';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import { Role, User } from '../users/entities/user.entity';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { Organization } from '@/module/organizations/entities/organization.entity';

@Controller('organizations/:orgId/members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Post('accept')
  @Auth(
      [Role.User],
      [{ param: 'orgId', type: 'organization' }],
  )
  async acceptInvitation(
      @Resource('organization') organization: Organization,
    @GetUser() user: User,
  ) {
    return this.membersService.acceptInvitation(organization, user);
  }

  @Post(':userId')
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', ownershipRequired: true }],
  )
  async inviteMember(
    @Resource('organization') organization: Organization,
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @GetUser() user: User,
  ) {
    const invitation = await this.membersService.createInvitation(
      organization,
      userId,
      user,
    );
    return {
      message: 'User invitation created successfully',
      userId: invitation.user.id,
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
