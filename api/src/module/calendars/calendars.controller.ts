import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Query,
  Param,
  BadRequestException,
} from '@nestjs/common';
import { CalendarsService } from '@/module/calendars/calendars.service';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Role, User } from '@/module/users/entities/user.entity';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { TimeSegmentsService } from '@/module/time-segments/time-segments.service';

@ApiTags('Calendars')
@Controller('organizations/:orgId/calendars')
export class CalendarsController {
  constructor(
    private readonly calendarService: CalendarsService,
    private readonly timeSegmentsService: TimeSegmentsService,
  ) {}

  @ApiOperation({ summary: 'Create a calendar for an organization' })
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', membershipRequired: true }],
  )
  @Post()
  async create(
    @Resource('organization') organization: Organization,
    @Body() createCalendarDto: CreateCalendarDto,
    @GetUser() user: User,
  ) {
    return this.calendarService.createCalendar(
      organization.id,
      user,
      createCalendarDto,
    );
  }

  @ApiOperation({ summary: 'Get all calendars for an organization' })
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', membershipRequired: true }],
  )
  @Get()
  async findAll(@Resource('organization') organization: Organization, @GetUser() user: User) {
    return this.calendarService.getCalendars(organization, user);
  }

  @ApiOperation({ summary: 'Get calendar by Id' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Get(':calendarId')
  async findById(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
  ) {
    return this.calendarService.getCalendarById(organization.id, calendar.id);
  }

  @ApiOperation({ summary: 'Update a calendar' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Patch(':calendarId')
  async update(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
    @Body() updateCalendarDto: UpdateCalendarDto,
  ) {
    return this.calendarService.updateCalendar(
      organization.id,
      calendar.id,
      updateCalendarDto,
    );
  }

  @Get(':calendarId/slots')
  @Auth(
    [],
    [
      { param: 'orgId', type: 'organization' },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  async getDiscreteSlots(
    @Param('calendarId') calendarId: string,
    @Param('orgId') orgId: string,
    @Query('start') startStr: string,
    @Query('end') endStr: string,
    @Query('slotDuration') slotDurationStr: string,
  ) {
    if (!startStr || !endStr) {
      throw new BadRequestException(
        'start and end query parameters are required and must be ISO date strings',
      );
    }

    const start = new Date(startStr);
    const end = new Date(endStr);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid start or end date format');
    }

    const slotDuration = parseInt(slotDurationStr, 10);
    if (isNaN(slotDuration) || slotDuration <= 0) {
      throw new BadRequestException('Invalid slotDuration query parameter');
    }

    return await this.timeSegmentsService.generateDiscreteSlots(
      orgId,
      calendarId,
      start,
      end,
      slotDuration,
    );
  }

  @ApiOperation({ summary: 'Delete a calendar' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Delete(':calendarId')
  async remove(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
    @GetUser() user: User,
  ) {
    await this.calendarService.deleteCalendar(
      organization.id,
      calendar.id,
      user.id,
    );
    return { message: 'Calendar deleted' };
  }
}
