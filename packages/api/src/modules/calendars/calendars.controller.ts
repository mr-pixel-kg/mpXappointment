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
import { CalendarRole } from '../../common/enums/calendar-role.enum';
import { CalendarVisibility } from '../../common/enums/calendar-visibility.enum';
import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Organization } from '../organizations/entities/organization.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import type { OrganizationAccess } from '../rbac/effective-role';
import { resolveEffectiveRole } from '../rbac/effective-role';
import { CalendarFormsService } from './calendar-forms.service';
import { CalendarMembersService } from './calendar-members.service';
import { CalendarsService } from './calendars.service';
import { AddCalendarMemberDto } from './dto/add-calendar-member.dto';
import { AdminCalendarQueryDto } from './dto/admin-calendar-query.dto';
import { PaginatedAdminCalendarResponseDto } from './dto/admin-calendar-response.dto';
import { AttachFormDto } from './dto/attach-form.dto';
import { CalendarFormQueryDto } from './dto/calendar-form-query.dto';
import { CalendarFormResponseDto } from './dto/calendar-form-response.dto';
import { CalendarMemberQueryDto } from './dto/calendar-member-query.dto';
import { CalendarMemberResponseDto } from './dto/calendar-member-response.dto';
import { CalendarQueryDto } from './dto/calendar-query.dto';
import { CalendarResponseDto } from './dto/calendar-response.dto';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { PaginatedCalendarFormResponseDto } from './dto/paginated-calendar-form-response.dto';
import { PaginatedCalendarMemberResponseDto } from './dto/paginated-calendar-member-response.dto';
import { PaginatedCalendarResponseDto } from './dto/paginated-calendar-response.dto';
import { PromotedLinkResponseDto } from './dto/promoted-link-response.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { UpdateCalendarFormDto } from './dto/update-calendar-form.dto';
import { UpdateCalendarMemberDto } from './dto/update-calendar-member.dto';
import { Calendar } from './entities/calendar.entity';
import { CalendarMember } from './entities/calendar-member.entity';
import { FileInterceptor } from '@nestjs/platform-express';
import { AVATAR_VALIDATION } from '../../storage/constants/storage.constants';
import { AvatarValidationPipe } from '../../storage/file-validation.pipe';

@ApiTags('Calendars')
@ApiBearerAuth('access_token')
@Controller()
export class CalendarsController {
  constructor(
    private readonly calendarsService: CalendarsService,
    private readonly calendarMembersService: CalendarMembersService,
    private readonly calendarFormsService: CalendarFormsService,
  ) {}

  @Get('calendars')
  @RequirePermissions(['global:calendars.read'])
  @ApiOperation({ summary: 'List All Calendars (Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of all calendars across organizations',
    type: PaginatedAdminCalendarResponseDto,
  })
  findAllAdmin(@Query() query: AdminCalendarQueryDto): Promise<PaginatedAdminCalendarResponseDto> {
    return this.calendarsService.findAllAdmin(query);
  }

  @Post('organizations/:organizationId/calendars')
  @RequirePermissions(['organization:calendars.create'])
  @ApiOperation({ summary: 'Create Calendar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({ status: 201, description: 'Calendar created', type: CalendarResponseDto })
  async create(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: CreateCalendarDto,
  ): Promise<CalendarResponseDto> {
    return this.calendarsService.create(organization.id, activeUser.userId, dto);
  }

  @Get('organizations/:organizationId/calendars')
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'List Calendars' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of accessible calendars',
    type: PaginatedCalendarResponseDto,
  })
  async findAll(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('access') access: OrganizationAccess,
    @ActiveUser() activeUser: ActiveUserData,
    @Query() query: CalendarQueryDto,
  ): Promise<PaginatedCalendarResponseDto> {
    return this.calendarsService.findByOrganizationPaginated(
      organization.id,
      activeUser.userId,
      access,
      query,
    );
  }

  @Get('organizations/:organizationId/calendars/by-slug/:slug')
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({ summary: 'Get Calendar by Slug' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'slug', description: 'Calendar slug' })
  @ApiResponse({ status: 200, description: 'Calendar details', type: CalendarResponseDto })
  @ApiResponse({ status: 404, description: 'Calendar not found' })
  async findBySlug(
    @ActiveOrganization('organization') organization: Organization,
    @ActiveOrganization('access') access: OrganizationAccess,
    @Param('slug') slug: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<CalendarResponseDto> {
    const calendar = await this.calendarsService.findBySlug(organization.id, slug);
    const calendarMember = await this.calendarMembersService.findMemberByUserId(
      calendar.id,
      activeUser.userId,
    );
    const memberRole = calendarMember?.role ?? null;
    const accessRole = resolveEffectiveRole(CalendarRole, {
      ...access,
      memberRole,
      orgVisible: calendar.visibility === CalendarVisibility.ORGANIZATION,
    });
    return this.calendarsService.toCalendarResponse(calendar, memberRole, accessRole);
  }

  @Get('organizations/:organizationId/calendars/:calendarId')
  @RequirePermissions(['calendar:calendar.read'])
  @ApiOperation({ summary: 'Get Calendar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Calendar details', type: CalendarResponseDto })
  @ApiResponse({ status: 403, description: 'No access to this calendar' })
  @ApiResponse({ status: 404, description: 'Calendar not found' })
  findOne(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('calendarMember') calendarMember: CalendarMember | null,
    @ActiveCalendar('accessRole') accessRole: CalendarRole | null,
  ): CalendarResponseDto {
    return this.calendarsService.toCalendarResponse(
      calendar,
      calendarMember?.role ?? null,
      accessRole,
    );
  }

  @Patch('organizations/:organizationId/calendars/:calendarId')
  @RequirePermissions(['calendar:calendar.update'])
  @ApiOperation({ summary: 'Update Calendar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: UpdateCalendarDto })
  @ApiResponse({ status: 200, description: 'Calendar updated', type: CalendarResponseDto })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  @ApiResponse({ status: 404, description: 'Calendar not found' })
  async update(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('calendarMember') calendarMember: CalendarMember | null,
    @ActiveCalendar('accessRole') accessRole: CalendarRole | null,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateCalendarDto,
  ): Promise<CalendarResponseDto> {
    return this.calendarsService.update(
      calendar,
      calendarMember,
      accessRole,
      activeUser.userId,
      dto,
    );
  }

  @Delete('organizations/:organizationId/calendars/:calendarId')
  @RequirePermissions(['calendar:calendar.delete'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Calendar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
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

  @Get('organizations/:organizationId/calendars/:calendarId/members')
  @RequirePermissions(['calendar:members.read'])
  @ApiOperation({ summary: 'List Calendar Members' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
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

  @Post('organizations/:organizationId/calendars/:calendarId/members')
  @RequirePermissions(['calendar:members.add'])
  @ApiOperation({ summary: 'Add Calendar Member' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: AddCalendarMemberDto })
  @ApiResponse({ status: 201, description: 'Member added', type: CalendarMemberResponseDto })
  @ApiResponse({ status: 400, description: 'User not in organization or already a member' })
  @ApiResponse({ status: 403, description: 'Requires editor or owner access' })
  async addMember(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('accessRole') actorRole: CalendarRole | null,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: AddCalendarMemberDto,
  ): Promise<CalendarMemberResponseDto> {
    return this.calendarMembersService.addMember(calendar, actorRole, activeUser.userId, dto);
  }

  @Patch('organizations/:organizationId/calendars/:calendarId/members/:memberId')
  @RequirePermissions(['calendar:members.update'])
  @ApiOperation({ summary: 'Update member role' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'memberId', description: 'Calendar Member ID', format: 'uuid' })
  @ApiBody({ type: UpdateCalendarMemberDto })
  @ApiResponse({ status: 200, description: 'Member role updated', type: CalendarMemberResponseDto })
  @ApiResponse({ status: 400, description: 'Cannot change your own role' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  async updateMemberRole(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveCalendar('accessRole') actorRole: CalendarRole | null,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateCalendarMemberDto,
  ): Promise<CalendarMemberResponseDto> {
    return this.calendarMembersService.updateMemberRole(
      calendar.id,
      memberId,
      actorRole,
      activeUser.userId,
      dto,
    );
  }

  @Delete('organizations/:organizationId/calendars/:calendarId/members/me')
  @RequirePermissions(['calendar:calendar.read'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Leave Calendar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Left calendar' })
  @ApiResponse({ status: 403, description: 'Owner cannot leave' })
  async leave(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.calendarMembersService.leave(calendar.id, activeUser.userId);
  }

  @Delete('organizations/:organizationId/calendars/:calendarId/members/:memberId')
  @RequirePermissions(['calendar:members.remove'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove Calendar Member' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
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

  @Post('organizations/:organizationId/calendars/:calendarId/avatar')
  @RequirePermissions(['calendar:calendar.update'])
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: AVATAR_VALIDATION.maxSize },
    }),
  )
  @ApiOperation({ summary: 'Upload Calendar Avatar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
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
          description: `Avatar image (max ${AVATAR_VALIDATION.maxSize / (1024 * 1024)}MB, allowed: ${AVATAR_VALIDATION.allowedMimeTypes.join(', ')})`,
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
    @ActiveCalendar('accessRole') accessRole: CalendarRole | null,
    @UploadedFile(AvatarValidationPipe) file: Express.Multer.File,
  ): Promise<CalendarResponseDto> {
    return this.calendarsService.uploadAvatar(calendar.id, calendarMember, accessRole, file);
  }

  @Delete('organizations/:organizationId/calendars/:calendarId/avatar')
  @RequirePermissions(['calendar:calendar.update'])
  @ApiOperation({ summary: 'Delete Calendar Avatar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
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
    @ActiveCalendar('accessRole') accessRole: CalendarRole | null,
  ): Promise<CalendarResponseDto> {
    return await this.calendarsService.deleteAvatar(calendar.id, calendarMember, accessRole);
  }

  @Get('organizations/:organizationId/calendars/:calendarId/promoted-links')
  @RequirePermissions(['organization:calendars.read'])
  @ApiOperation({
    summary: 'List Promoted Booking Links',
    description:
      'Booking links the calendar owners promoted to all organization members. Does not require access to the calendar itself.',
  })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({ status: 200, type: [PromotedLinkResponseDto] })
  async findPromotedLinks(
    @ActiveOrganization('organization') organization: Organization,
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
  ): Promise<PromotedLinkResponseDto[]> {
    return this.calendarFormsService.findPromotedByCalendar(organization.id, calendarId);
  }

  @Get('organizations/:organizationId/calendars/:calendarId/forms')
  @RequirePermissions(['calendar:calendar.read'])
  @ApiOperation({ summary: 'List Calendar Forms' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of forms attached to calendar',
    type: PaginatedCalendarFormResponseDto,
  })
  async findForms(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Query() query: CalendarFormQueryDto,
  ): Promise<PaginatedCalendarFormResponseDto> {
    return this.calendarFormsService.findByCalendarPaginated(calendar.id, query);
  }

  @Post('organizations/:organizationId/calendars/:calendarId/forms')
  @RequirePermissions(['calendar:calendar.update'])
  @ApiOperation({ summary: 'Attach Form to Calendar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: AttachFormDto })
  @ApiResponse({ status: 201, description: 'Form attached', type: CalendarFormResponseDto })
  @ApiResponse({ status: 400, description: 'Form already attached or not in same organization' })
  async attachForm(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: AttachFormDto,
  ): Promise<CalendarFormResponseDto> {
    return this.calendarFormsService.attachForm(calendar, activeUser.userId, dto);
  }

  @Get('organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId')
  @RequirePermissions(['calendar:calendar.read'])
  @ApiOperation({ summary: 'Get Calendar Form' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', description: 'Calendar Form ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Calendar form details', type: CalendarFormResponseDto })
  @ApiResponse({ status: 404, description: 'Calendar form not found' })
  async findOneForm(
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
  ): Promise<CalendarFormResponseDto> {
    const calendarForm = await this.calendarFormsService.findById(calendarFormId);
    return this.calendarFormsService.toResponse(calendarForm);
  }

  @Patch('organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId')
  @RequirePermissions(['calendar:calendar.update'])
  @ApiOperation({ summary: 'Update Calendar Form' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', description: 'Calendar Form ID', format: 'uuid' })
  @ApiBody({ type: UpdateCalendarFormDto })
  @ApiResponse({ status: 200, description: 'Calendar form updated', type: CalendarFormResponseDto })
  @ApiResponse({ status: 400, description: 'Slug already in use' })
  @ApiResponse({ status: 404, description: 'Calendar form not found' })
  async updateForm(
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateCalendarFormDto,
  ): Promise<CalendarFormResponseDto> {
    return this.calendarFormsService.update(calendarFormId, activeUser.userId, dto);
  }

  @Delete('organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId')
  @RequirePermissions(['calendar:calendar.update'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Detach Form from Calendar' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', description: 'Calendar Form ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Form detached' })
  @ApiResponse({ status: 404, description: 'Calendar form not found' })
  async detachForm(
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.calendarFormsService.detach(calendarFormId, activeUser.userId);
  }
}
