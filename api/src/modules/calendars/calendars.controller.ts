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
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ActiveCalendar } from '../../common/decorators/active-calendar.decorator';
import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Organization } from '../organizations/entities/organization.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { CalendarsService } from './calendars.service';
import { CalendarMembersService } from './calendar-members.service';
import { AddCalendarMemberDto } from './dto/add-calendar-member.dto';
import { CalendarMemberQueryDto } from './dto/calendar-member-query.dto';
import { CalendarMemberResponseDto } from './dto/calendar-member-response.dto';
import { CalendarQueryDto } from './dto/calendar-query.dto';
import { CalendarResponseDto } from './dto/calendar-response.dto';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { PaginatedCalendarMemberResponseDto } from './dto/paginated-calendar-member-response.dto';
import { PaginatedCalendarResponseDto } from './dto/paginated-calendar-response.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { UpdateCalendarMemberDto } from './dto/update-calendar-member.dto';
import { Calendar } from './entities/calendar.entity';
import { CalendarMember } from './entities/calendar-member.entity';
import { FileInterceptor } from '@nestjs/platform-express';
import { AVATAR_ALLOWED_MIME_TYPES, AVATAR_MAX_SIZE } from './constants/avatar.constants';
import { AvatarValidationPipe } from '../users/pipes/avatar-validation.pipe';

@ApiTags('Calendars')
@ApiBearerAuth('access_token')
@Controller('organizations/:id/calendars')
export class CalendarsController {
  constructor(
    private readonly calendarsService: CalendarsService,
    private readonly calendarMembersService: CalendarMembersService,
  ) {}

  @Post()
  @RequirePermissions(['organization:calendars.create'])
  @ApiOperation({ summary: 'Create Calendar' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 201, description: 'Calendar created', type: CalendarResponseDto })
  async create(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: CreateCalendarDto,
  ): Promise<CalendarResponseDto> {
    return this.calendarsService.create(organization.id, activeUser.userId, dto);
  }

  @Get()
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'List Calendars' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of accessible calendars',
    type: PaginatedCalendarResponseDto,
  })
  async findAll(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveUser() activeUser: ActiveUserData,
    @Query() query: CalendarQueryDto,
  ): Promise<PaginatedCalendarResponseDto> {
    return this.calendarsService.findByOrganizationPaginated(
      organization.id,
      activeUser.userId,
      query,
    );
  }

  @Get('by-slug/:slug')
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'Get Calendar by Slug' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'slug', description: 'Calendar slug' })
  @ApiResponse({ status: 200, description: 'Calendar details', type: CalendarResponseDto })
  @ApiResponse({ status: 404, description: 'Calendar not found' })
  async findBySlug(
    @ActiveOrganization('organization') organization: Organization,
    @Param('slug') slug: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<CalendarResponseDto> {
    const calendar = await this.calendarsService.findBySlug(organization.id, slug);
    const calendarMember = await this.calendarMembersService.findMemberByUserId(
      calendar.id,
      activeUser.userId,
    );
    return this.calendarsService.toCalendarResponse(calendar, calendarMember?.role ?? null);
  }

  @Get(':calendarId')
  @RequirePermissions(['calendar:calendar.read'])
  @ApiOperation({ summary: 'Get Calendar' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Calendar details', type: CalendarResponseDto })
  @ApiResponse({ status: 403, description: 'No access to this calendar' })
  @ApiResponse({ status: 404, description: 'Calendar not found' })
  findOne(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('calendarMember') calendarMember: CalendarMember | null,
  ): CalendarResponseDto {
    return this.calendarsService.toCalendarResponse(calendar, calendarMember?.role ?? null);
  }

  @Patch(':calendarId')
  @RequirePermissions(['calendar:calendar.update'])
  @ApiOperation({ summary: 'Update Calendar' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: UpdateCalendarDto })
  @ApiResponse({ status: 200, description: 'Calendar updated', type: CalendarResponseDto })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  @ApiResponse({ status: 404, description: 'Calendar not found' })
  async update(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('calendarMember') calendarMember: CalendarMember | null,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateCalendarDto,
  ): Promise<CalendarResponseDto> {
    return this.calendarsService.update(calendar, calendarMember, activeUser.userId, dto);
  }

  @Delete(':calendarId')
  @RequirePermissions(['calendar:calendar.delete'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Calendar' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Calendar deleted' })
  @ApiResponse({ status: 403, description: 'Only owner can delete' })
  @ApiResponse({ status: 404, description: 'Calendar not found' })
  async delete(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.calendarsService.delete(calendar, activeUser.userId);
  }

  @Get(':calendarId/members')
  @RequirePermissions(['calendar:members.read'])
  @ApiOperation({ summary: 'List Calendar Members' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of calendar members',
    type: PaginatedCalendarMemberResponseDto,
  })
  async findMembers(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Query() query: CalendarMemberQueryDto,
  ): Promise<PaginatedCalendarMemberResponseDto> {
    return this.calendarMembersService.findByCalendarPaginated(calendar.id, query);
  }

  @Post(':calendarId/members')
  @RequirePermissions(['calendar:members.add'])
  @ApiOperation({ summary: 'Add Calendar Member' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: AddCalendarMemberDto })
  @ApiResponse({ status: 201, description: 'Member added', type: CalendarMemberResponseDto })
  @ApiResponse({ status: 400, description: 'User not in organization or already a member' })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  async addMember(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('calendarMember') actorMember: CalendarMember | null,
    @Body() dto: AddCalendarMemberDto,
  ): Promise<CalendarMemberResponseDto> {
    return this.calendarMembersService.addMember(calendar, actorMember, dto);
  }

  @Patch(':calendarId/members/:memberId')
  @RequirePermissions(['calendar:members.update'])
  @ApiOperation({ summary: 'Update Calendar Member Role' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'memberId', description: 'Calendar Member ID', format: 'uuid' })
  @ApiBody({ type: UpdateCalendarMemberDto })
  @ApiResponse({ status: 200, description: 'Member role updated', type: CalendarMemberResponseDto })
  @ApiResponse({ status: 400, description: 'Cannot change your own role' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async updateMemberRole(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('calendarMember') actorMember: CalendarMember | null,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateCalendarMemberDto,
  ): Promise<CalendarMemberResponseDto> {
    return this.calendarMembersService.updateMemberRole(
      calendar.id,
      memberId,
      actorMember,
      activeUser.userId,
      dto,
    );
  }

  @Delete(':calendarId/members/:memberId')
  @RequirePermissions(['calendar:members.remove'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove Calendar Member' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'memberId', description: 'Calendar Member ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Member removed' })
  @ApiResponse({ status: 400, description: 'Cannot remove yourself' })
  @ApiResponse({ status: 403, description: 'Cannot remove owner' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async removeMember(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.calendarMembersService.removeMember(calendar.id, memberId, activeUser.userId);
  }

  @Delete(':calendarId/members/me')
  @RequirePermissions(['calendar:calendar.read'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Leave Calendar' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Left calendar' })
  @ApiResponse({ status: 403, description: 'Owner cannot leave' })
  async leave(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.calendarMembersService.leave(calendar.id, activeUser.userId);
  }

  @Post(':calendarId/avatar')
  @RequirePermissions(['calendar:calendar.update'])
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: AVATAR_MAX_SIZE,
      },
    }),
  )
  @ApiOperation({ summary: 'Upload Calendar Avatar' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: `Avatar image (max ${AVATAR_MAX_SIZE / (1024 * 1024)}MB, allowed: ${AVATAR_ALLOWED_MIME_TYPES.join(', ')})`,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    type: CalendarResponseDto,
    description: 'Avatar uploaded successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  @ApiResponse({ status: 413, description: 'File too large' })
  @ApiResponse({ status: 415, description: 'Unsupported media type' })
  async uploadAvatar(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('calendarMember') calendarMember: CalendarMember | null,
    @UploadedFile(AvatarValidationPipe) file: Express.Multer.File,
  ): Promise<CalendarResponseDto> {
    return this.calendarsService.uploadAvatar(calendar.id, calendarMember, file);
  }

  @Delete(':calendarId/avatar')
  @RequirePermissions(['calendar:calendar.update'])
  @ApiOperation({ summary: 'Delete Calendar Avatar' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    type: CalendarResponseDto,
    description: 'Avatar deleted successfully',
  })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  @ApiResponse({ status: 404, description: 'No avatar to delete' })
  async deleteAvatar(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('calendarMember') calendarMember: CalendarMember | null,
  ): Promise<CalendarResponseDto> {
    return await this.calendarsService.deleteAvatar(calendar.id, calendarMember);
  }
}
