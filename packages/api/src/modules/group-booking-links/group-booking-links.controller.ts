import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { CreateGroupBookingLinkDto } from './dto/create-group-booking-link.dto';
import { GroupBookingLinkResponseDto } from './dto/group-booking-link-response.dto';
import { UpdateGroupBookingLinkDto } from './dto/update-group-booking-link.dto';
import { GroupBookingLinksService } from './group-booking-links.service';

@ApiTags('Group Booking Links')
@ApiBearerAuth('access_token')
@Controller('organizations/:organizationId/group-booking-links')
export class GroupBookingLinksController {
  constructor(private readonly groupBookingLinksService: GroupBookingLinksService) {}

  @Get()
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'List group booking links visible to the current user' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiResponse({ status: 200, type: [GroupBookingLinkResponseDto] })
  async findAll(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<GroupBookingLinkResponseDto[]> {
    return this.groupBookingLinksService.findAll(organizationId, activeUser.userId);
  }

  @Post()
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'Create a group booking link' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiResponse({ status: 201, type: GroupBookingLinkResponseDto })
  async create(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Body() dto: CreateGroupBookingLinkDto,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<GroupBookingLinkResponseDto> {
    return this.groupBookingLinksService.create(organizationId, dto, activeUser.userId);
  }

  @Get(':linkId')
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'Get a group booking link' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'linkId', format: 'uuid' })
  @ApiResponse({ status: 200, type: GroupBookingLinkResponseDto })
  @ApiResponse({ status: 404, description: 'Group booking link not found' })
  async findOne(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<GroupBookingLinkResponseDto> {
    return this.groupBookingLinksService.findOne(organizationId, linkId, activeUser.userId);
  }

  @Patch(':linkId')
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'Update a group booking link' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'linkId', format: 'uuid' })
  @ApiResponse({ status: 200, type: GroupBookingLinkResponseDto })
  @ApiResponse({ status: 403, description: 'Not allowed to manage this link' })
  async update(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
    @Body() dto: UpdateGroupBookingLinkDto,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<GroupBookingLinkResponseDto> {
    return this.groupBookingLinksService.update(organizationId, linkId, dto, activeUser.userId);
  }

  @Delete(':linkId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'Delete a group booking link' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'linkId', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Group booking link deleted' })
  @ApiResponse({ status: 403, description: 'Not allowed to manage this link' })
  async remove(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.groupBookingLinksService.remove(organizationId, linkId, activeUser.userId);
  }
}
