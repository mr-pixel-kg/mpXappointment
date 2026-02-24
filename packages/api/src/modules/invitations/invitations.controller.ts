import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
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

import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { MemberResponseDto } from '../memberships/dto/member-response.dto';
import { Organization } from '../organizations/entities/organization.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { AcceptByCodeDto } from './dto/accept-by-code.dto';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { InvitationCodeResponseDto } from './dto/invitation-code-response.dto';
import { InvitationLinkResponseDto } from './dto/invitation-link-response.dto';
import { InvitationQueryDto } from './dto/invitation-query.dto';
import { InvitationResponseDto } from './dto/invitation-response.dto';
import { PaginatedInvitationResponseDto } from './dto/paginated-invitation-response.dto';
import { InvitationsService } from './invitations.service';

@ApiTags('Invitations')
@ApiBearerAuth('access_token')
@Controller()
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post('organizations/:organizationId/invitations')
  @RequirePermissions(['organization:invitations.manage'])
  @ApiOperation({ summary: 'Create Invitation' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiBody({ type: CreateInvitationDto })
  @ApiResponse({ status: 201, description: 'Invitation created', type: InvitationResponseDto })
  @ApiResponse({ status: 409, description: 'User already member or invitation pending' })
  async create(
    @ActiveUser() activeUser: ActiveUserData,
    @ActiveOrganization('organization') organization: Organization,
    @Body() dto: CreateInvitationDto,
  ): Promise<InvitationResponseDto> {
    return this.invitationsService.create(organization.id, activeUser.userId, organization, dto);
  }

  @Get('organizations/:organizationId/invitations')
  @RequirePermissions(['organization:invitations.read'])
  @ApiOperation({ summary: 'List invitations' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of pending invitations',
    type: PaginatedInvitationResponseDto,
  })
  async findAll(
    @ActiveOrganization('organization') organization: Organization,
    @Query() query: InvitationQueryDto,
  ): Promise<PaginatedInvitationResponseDto> {
    return this.invitationsService.findPendingByOrgPaginated(organization.id, query);
  }

  @Delete('organizations/:organizationId/invitations/:invitationId')
  @RequirePermissions(['organization:invitations.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke Invitation' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'invitationId', description: 'Invitation ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Invitation revoked' })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  async revoke(
    @ActiveUser() activeUser: ActiveUserData,
    @ActiveOrganization('organization') organization: Organization,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
  ): Promise<void> {
    await this.invitationsService.revoke(invitationId, organization.id, activeUser.userId);
  }

  @Get('organizations/:organizationId/invitations/:invitationId/code')
  @RequirePermissions(['organization:invitations.share'])
  @ApiOperation({ summary: 'Get Invitation Code' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'invitationId', description: 'Invitation ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Invitation code', type: InvitationCodeResponseDto })
  @ApiResponse({ status: 404, description: 'Invitation not found or not pending' })
  async getCode(
    @ActiveOrganization('organization') organization: Organization,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
  ): Promise<InvitationCodeResponseDto> {
    const code = await this.invitationsService.getInvitationCode(invitationId, organization.id);
    return { code };
  }

  @Get('organizations/:organizationId/invitations/:invitationId/link')
  @RequirePermissions(['organization:invitations.share'])
  @ApiOperation({ summary: 'Get Invitation Link' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'invitationId', description: 'Invitation ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Invitation link', type: InvitationLinkResponseDto })
  @ApiResponse({ status: 404, description: 'Invitation not found or not pending' })
  async getLink(
    @ActiveOrganization('organization') organization: Organization,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
  ): Promise<InvitationLinkResponseDto> {
    const link = await this.invitationsService.getInvitationLink(invitationId, organization.id);
    return { link };
  }

  @Post('invitations/:token/accept')
  @ApiOperation({ summary: 'Accept Invitation' })
  @ApiParam({ name: 'token', description: 'Invitation token' })
  @ApiResponse({ status: 200, description: 'Invitation accepted', type: MemberResponseDto })
  @ApiResponse({ status: 400, description: 'Invitation expired' })
  @ApiResponse({ status: 403, description: 'Email mismatch' })
  @ApiResponse({ status: 404, description: 'Invalid invitation' })
  async accept(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('token') token: string,
  ): Promise<MemberResponseDto> {
    const membership = await this.invitationsService.accept(token, activeUser.userId);
    return plainToInstance(MemberResponseDto, membership, { excludeExtraneousValues: true });
  }

  @Post('invitations/accept-by-code')
  @ApiOperation({ summary: 'Accept invitation' })
  @ApiBody({ type: AcceptByCodeDto })
  @ApiResponse({ status: 200, description: 'Invitation accepted', type: MemberResponseDto })
  @ApiResponse({ status: 400, description: 'Invitation expired' })
  @ApiResponse({ status: 403, description: 'Email mismatch' })
  @ApiResponse({ status: 404, description: 'Invalid invitation code' })
  async acceptByCode(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: AcceptByCodeDto,
  ): Promise<MemberResponseDto> {
    const membership = await this.invitationsService.acceptByCode(dto.code, activeUser.userId);
    return plainToInstance(MemberResponseDto, membership, { excludeExtraneousValues: true });
  }
}
