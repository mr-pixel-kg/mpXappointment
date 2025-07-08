import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {ApiOperation, ApiParam, ApiQuery, ApiTags} from '@nestjs/swagger';
import {CalendarsService} from './calendars.service';
import {CreateCalendarDto} from './dto/create-calendar.dto';
import {UpdateCalendarDto} from './dto/update-calendar.dto';
import {Calendar} from './entities/calendar.entity';
import {Auth} from '@/modules/auth/decorators/auth.decorator';
import {AuthType} from '@/modules/auth/enums/auth-type.enum';
import {ApiPaginationQuery} from '@/common/decorators/api-pagination-query.decorator';
import {RequiredMembershipRole} from '@/modules/memberships/decorators/membership-role.decorator';
import {MembershipRole} from '@/modules/memberships/enums/membership-role.enum';
import {CurrentOrganization} from '@/modules/organizations/decorators/current-organization.decorator';
import {Organization} from '@/modules/organizations/entities/organization.entity';
import {Paginate, Paginated, PaginateQuery} from 'nestjs-paginate';
import {CurrentMembership} from '@/modules/memberships/decorators/current-membership.decorator';
import {Membership} from '@/modules/memberships/entities/membership.entity';
import {TimeSegmentsService} from "@/modules/time-segments/time-segments.service";

@ApiTags('Calendars')
@Controller()
@Auth(AuthType.Bearer)
export class CalendarsController {
  constructor(
      private readonly calendarsService: CalendarsService,
  private readonly timeSegmentsService: TimeSegmentsService

) {}

  @Post('/organizations/:organizationId/calendars')
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @ApiOperation({ summary: 'Create a new calendar' })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async create(
      @Body() createCalendarDto: CreateCalendarDto,
      @Param('organizationId', ParseUUIDPipe) organizationId: string,
      @CurrentMembership() membership: Membership,
  ): Promise<Calendar> {
    return this.calendarsService.create(
        createCalendarDto,
        organizationId,
        membership,
    );
  }

  @Get('/organizations/:organizationId/calendars')
  @ApiOperation({ summary: 'Get all calendars for the current organization' })
  @ApiPaginationQuery()
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async findAll(
      @Paginate() query: PaginateQuery,
      @CurrentOrganization() organization: Organization,
  ): Promise<Paginated<Calendar>> {
    return this.calendarsService.findAll(query, organization);
  }

  @Get('/organizations/:organizationId/calendars/:calendarId')
  @ApiOperation({ summary: 'Get a calendar by ID' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async findOne(
      @Param('calendarId', ParseUUIDPipe) calendarId: string,
      @CurrentOrganization() organization: Organization,
  ): Promise<Calendar> {
    return this.calendarsService.findOne(calendarId, organization);
  }

  @Patch('/organizations/:organizationId/calendars/:calendarId')
  @RequiredMembershipRole(MembershipRole.MEMBER)
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  async update(
      @Param('calendarId', ParseUUIDPipe) calendarId: string,
      @CurrentOrganization() organization: Organization,
      @Body() updateCalendarDto: UpdateCalendarDto,
  ): Promise<Calendar> {
    return this.calendarsService.update(
        calendarId,
        updateCalendarDto,
        organization,
    );
  }

  @Delete('/organizations/:organizationId/calendars/:calendarId')
  @ApiOperation({ summary: 'Delete a calendar' })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @RequiredMembershipRole(MembershipRole.MEMBER)
  async remove(
      @Param('calendarId', ParseUUIDPipe) calendarId: string,
      @CurrentOrganization() organization: Organization,
  ): Promise<{ message: string }> {
    await this.calendarsService.remove(calendarId, organization);
    return { message: 'Calendar deleted successfully' };
  }

  @Get('/:organizationId/calendars/:calendarId/available-slots')
  @ApiOperation({ summary: 'Get available time slots for a calendar' })
  @ApiParam({
    name: 'calendarId',
    type: 'string',
    format: 'uuid',
    required: true,
    description: 'Calendar UUID',
    example: '0bdfbd0a-5ac6-4c21-8aaf-7ddadf1a7a9c',
  })
  @ApiQuery({
    name: 'from',
    type: 'string',
    required: true,
    description: 'Start datetime (ISO format)',
    example: new Date(Date.now()).toISOString(),
  })
  @ApiParam({
    name: 'organizationId',
    type: 'string',
    format: 'uuid',
    description: 'Organization UUID',
    required: true,
  })
  @ApiQuery({
    name: 'to',
    type: 'string',
    required: true,
    description: 'End datetime (ISO format)',
    example: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  })
  @ApiQuery({
    name: 'slotSize',
    type: 'number',
    required: false,
    description: 'Slot size in minutes (must match calendar allowed values)',
    example: 30,
  })
  @Auth(AuthType.None)
  async getAvailableSlots(
      @Param('calendarId', ParseUUIDPipe) calendarId: string,
      @Query('from') from: string,
      @Query('to') to: string,
      @Query('slotSize') slotSize: string,
      @CurrentOrganization() organization: Organization,
  ) {
    const slotSizeMinutes = slotSize ? parseInt(slotSize, 10) : 30;

    const calendar = await this.calendarsService.findOne(calendarId, organization);

    if (
        calendar.allowedSlotSizes &&
        !calendar.allowedSlotSizes.includes(slotSizeMinutes)
    ) {
      throw new BadRequestException(
          `Slot size ${slotSizeMinutes} is not allowed for this calendar. Allowed: [${calendar.allowedSlotSizes.join(', ')}]`,
      );
    }

    return this.timeSegmentsService.getAvailableSlots(
        calendarId,
        from,
        to,
        slotSizeMinutes,
    );
  }
}
