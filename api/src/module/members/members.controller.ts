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
import { User } from '../users/entities/user.entity';

@Controller('organizations/:orgId/members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Post('accept')
  @Auth('User')
  async acceptInvitation(
    @Param('orgId', new ParseUUIDPipe()) orgId: string,
    @GetUser() user: User,
  ) {
    return this.membersService.acceptInvitation(orgId, user.id);
  }

  @Post(':userId')
  @Auth('User')
  async inviteMember(
    @Param('orgId', new ParseUUIDPipe()) orgId: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @GetUser() user: User,
  ) {
    const invitation = await this.membersService.createInvitation(
      orgId,
      userId,
      user.id,
    );
    return {
      message: 'User invitation created successfully',
      userId: invitation.user.id,
      organizationId: invitation.organization.id,
      role: invitation.role,
    };
  }

  @Patch(':userId')
  @Auth('User')
  async updateMemberRole(
    @Param('orgId', new ParseUUIDPipe()) orgId: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body() dto: UpdateMemberRoleDto,
    @GetUser() user: User,
  ) {
    return this.membersService.updateMemberRole(
      orgId,
      userId,
      dto.role,
      user.id,
    );
  }

  @Delete(':userId')
  @Auth('User')
  async removeMember(
    @Param('orgId', new ParseUUIDPipe()) orgId: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @GetUser() user: User,
  ) {
    return this.membersService.removeMemberFromOrganization(
      orgId,
      userId,
      user.id,
    );
  }
}
