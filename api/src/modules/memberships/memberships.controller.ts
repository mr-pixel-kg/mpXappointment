import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Delete,
  Patch,
  NotFoundException,
  ForbiddenException,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';

import { MembershipsService } from './memberships.service';

import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { ActiveUser } from '@/modules/auth/decorators/active-user.decorator';

import { User } from '@/modules/users/entities/user.entity';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { MembershipRole } from './enums/membership-role.enum';
import { TransferOwnershipDto } from '@/modules/memberships/dto/transfer-ownership.dto';
import { Paginate, PaginateQuery } from 'nestjs-paginate';
import { RequiredMembershipRole } from '@/modules/memberships/decorators/membership-role.decorator';
import { CurrentOrganization } from '@/modules/organizations/decorators/current-organization.decorator';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { CurrentMembership } from '@/modules/memberships/decorators/current-membership.decorator';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { ApiPaginationQuery } from '@/common/decorators/api-pagination-query.decorator';
import { UsersService } from '@/modules/users/users.service';

@Controller()
@Auth(AuthType.Bearer)
@ApiTags('memberships')
export class MembershipsController {
  constructor(
    private readonly membershipsService: MembershipsService,
    private readonly usersService: UsersService,
  ) {}

  @Get('/invite/details')
  @ApiOperation({
    summary:
      'Validate invite identifier (token or membership id) and get organization info',
  })
  async validateInviteIdentifier(
    @ActiveUser() user: User,
    @Query('identifier') identifier: string,
  ) {
    return this.membershipsService.validateInviteIdentifier(
      user.id,
      identifier,
    );
  }

  @Post('/organizations/:organizationId/memberships/invite')
  @ApiOperation({ summary: 'Invite a user to join an organization' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  async inviteUser(
    @ActiveUser() user: User,
    @CurrentOrganization() organization: Organization,
    @Body() dto: InviteMemberDto,
  ) {
    return this.membershipsService.inviteMember(
      dto.email,
      organization,
      dto.role,
      user,
    );
  }

  @Post('/organizations/:organizationId/memberships/accept')
  @ApiOperation({ summary: 'Accept a pending invitation' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  async accept(
    @ActiveUser() user: User,
    @CurrentOrganization() organization: Organization,
    @Query('identifier') identifier: string,
  ) {
    return this.membershipsService.acceptInvitation(
      user,
      organization.id,
      identifier,
    );
  }

  @Post('/organizations/:organizationId/memberships/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a pending invitation' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  async reject(
    @ActiveUser() user: User,
    @CurrentOrganization() organization: Organization,
    @Query('identifier') identifier?: string,
  ) {
    await this.membershipsService.rejectInvitation(
      user.id,
      organization.id,
      identifier,
    );
    return { message: 'Invitation rejected successfully' };
  }

  @Get('/organizations/:organizationId/memberships')
  @ApiOperation({ summary: 'Get members of an organization' })
  @ApiPaginationQuery()
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async listMembers(
    @Paginate() query: PaginateQuery,
    @CurrentOrganization() organization: Organization,
  ) {
    return this.membershipsService.getMembersForOrganization(
      organization.id,
      query,
    );
  }

  @Patch('/organizations/:organizationId/memberships/:userId/role')
  @ApiOperation({ summary: 'Update member role' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async updateRole(
    @CurrentOrganization() organization: Organization,
    @Param('userId', ParseUUIDPipe) targetId: string,
    @Body() dto: UpdateMemberDto,
  ) {
    return this.membershipsService.updateMemberRole(
      targetId,
      organization.id,
      dto.role,
    );
  }

  @Delete('/organizations/:organizationId/memberships/:membershipId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @ApiParam({
    name: 'membershipId',
    type: 'string',
    format: 'uuid',
    description: 'Membership UUID',
    required: true,
  })
  @ApiOperation({ summary: 'Remove member from organization' })
  @RequiredMembershipRole(MembershipRole.ADMIN)
  async remove(
    @ActiveUser() user: User,
    @CurrentOrganization() organization: Organization,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
  ) {
    await this.membershipsService.removeMember(
      membershipId,
      user.id,
      organization.id,
    );
  }

  @Post('/organizations/:organizationId/memberships/transfer-ownership')
  @ApiOperation({ summary: 'Transfer ownership' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @RequiredMembershipRole(MembershipRole.OWNER)
  async transferOwnership(
    @ActiveUser() user: User,
    @CurrentOrganization() organization: Organization,
    @Body() body: TransferOwnershipDto,
  ) {
    const newOwner = await this.usersService.findByEmail(body.email);
    if (!newOwner) {
      throw new NotFoundException('User with this email not found');
    }

    await this.membershipsService.transferOwnership(
      user.id,
      newOwner.id,
      organization.id,
    );
    return { message: 'Ownership transferred successfully' };
  }

  @Post('/organizations/:organizationId/memberships/leave')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Leave an organization' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async leave(
    @ActiveUser() user: User,
    @CurrentMembership() membership: Membership,
    @CurrentOrganization() organization: Organization,
  ) {
    if (membership.role === MembershipRole.OWNER) {
      throw new ForbiddenException(
        'Owners must transfer ownership before leaving',
      );
    }

    await this.membershipsService.removeMember(
      membership.id,
      user.id,
      organization.id,
    );
  }
}
