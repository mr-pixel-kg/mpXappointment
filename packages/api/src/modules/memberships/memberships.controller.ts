import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { Organization } from '../organizations/entities/organization.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { Role } from '../rbac/enums/role.enum';
import { AddOrganizationMemberDto } from './dto/add-organization-member.dto';
import { MemberResponseDto } from './dto/member-response.dto';
import { MembershipQueryDto } from './dto/membership-query.dto';
import { PaginatedMemberResponseDto } from './dto/paginated-member-response.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { Membership } from './entities/membership.entity';
import { MembershipsService } from './memberships.service';
import { UsersService } from '../users/users.service';

@ApiTags('Memberships')
@ApiBearerAuth('access_token')
@Controller('organizations/:organizationId/members')
export class MembershipsController {
  constructor(
    private readonly membershipsService: MembershipsService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  @RequirePermissions(['organization:members.read'])
  @ApiOperation({ summary: 'List members' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of organization members',
    type: PaginatedMemberResponseDto,
  })
  async findAll(
    @ActiveOrganization('organization') organization: Organization,
    @Query() query: MembershipQueryDto,
  ): Promise<PaginatedMemberResponseDto> {
    const result = await this.membershipsService.findByOrganizationPaginated(
      organization.id,
      query,
    );
    return {
      ...result,
      items: result.items.map((m) =>
        plainToInstance(MemberResponseDto, m, { excludeExtraneousValues: true }),
      ),
    };
  }

  @Post()
  @RequirePermissions(['organization:members.manage'])
  @ApiOperation({ summary: 'Add member directly (global admin only)' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiBody({ type: AddOrganizationMemberDto })
  @ApiResponse({ status: 201, description: 'Member added', type: MemberResponseDto })
  @ApiResponse({ status: 400, description: 'Cannot assign owner role / Already a member' })
  @ApiResponse({ status: 403, description: 'Only global admins can add members directly' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async addMember(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveUser('userId') actorUserId: string,
    @Body() dto: AddOrganizationMemberDto,
  ): Promise<MemberResponseDto> {
    const actor = await this.usersService.findById(actorUserId);
    if (actor.role !== Role.ADMIN) {
      throw new ForbiddenException('Only global admins can add members directly');
    }

    const role = dto.role ?? OrganizationRole.MEMBER;

    if (role === OrganizationRole.OWNER) {
      throw new BadRequestException(
        'Cannot assign owner role. Use the transfer ownership endpoint.',
      );
    }

    await this.usersService.findById(dto.userId);

    const existing = await this.membershipsService.findByUserAndOrg(dto.userId, organization.id);
    if (existing) {
      throw new BadRequestException('User is already a member of this organization');
    }

    const membership = await this.membershipsService.create(organization.id, dto.userId, role);
    const full = await this.membershipsService.findById(membership.id);
    return plainToInstance(MemberResponseDto, full, { excludeExtraneousValues: true });
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Leave Organization' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Left organization' })
  @ApiResponse({ status: 403, description: 'Owner cannot leave' })
  async leave(@ActiveOrganization('membership') membership: Membership): Promise<void> {
    await this.membershipsService.leave(membership);
  }

  @Patch(':memberId')
  @RequirePermissions(['organization:members.manage'])
  @ApiOperation({ summary: 'Update Member Role' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'memberId', description: 'Membership ID', format: 'uuid' })
  @ApiBody({ type: UpdateMemberRoleDto })
  @ApiResponse({ status: 200, description: 'Member role updated', type: MemberResponseDto })
  @ApiResponse({ status: 400, description: 'Cannot change your own role' })
  @ApiResponse({ status: 403, description: 'Cannot change owner role' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async updateRole(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('membership') actorMembership: Membership | null,
    @ActiveUser('userId') actorUserId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() dto: UpdateMemberRoleDto,
  ): Promise<MemberResponseDto> {
    const membership = await this.membershipsService.updateRole(
      organization.id,
      memberId,
      dto.role,
      actorMembership,
      actorUserId,
    );
    return plainToInstance(MemberResponseDto, membership, { excludeExtraneousValues: true });
  }

  @Delete(':memberId')
  @RequirePermissions(['organization:members.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove Member' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'memberId', description: 'Membership ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Member removed' })
  @ApiResponse({ status: 400, description: 'Cannot remove yourself' })
  @ApiResponse({ status: 403, description: 'Cannot remove owner' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async remove(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('membership') actorMembership: Membership | null,
    @ActiveUser('userId') actorUserId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<void> {
    await this.membershipsService.removeById(
      organization.id,
      memberId,
      actorMembership,
      actorUserId,
    );
  }

  @Post(':memberId/transfer-ownership')
  @RequirePermissions(['organization:members.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Transfer Ownership' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'memberId', description: 'Target membership ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Ownership transferred' })
  @ApiResponse({ status: 400, description: 'Cannot transfer to yourself' })
  @ApiResponse({ status: 403, description: 'Only owner can transfer' })
  @ApiResponse({ status: 404, description: 'Target member not found' })
  async transferOwnership(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('membership') actorMembership: Membership,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<void> {
    if (actorMembership.role !== OrganizationRole.OWNER) {
      throw new ForbiddenException('Only the owner can transfer ownership');
    }
    const targetMembership = await this.membershipsService.findById(memberId);
    await this.membershipsService.transferOwnership(
      organization.id,
      actorMembership.user.id,
      targetMembership.user.id,
    );
  }
}
