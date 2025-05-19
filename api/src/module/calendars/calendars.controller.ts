import { Controller, Post, Get, Patch, Delete, Body } from '@nestjs/common';
import { CalendarsService } from '@/module/calendars/calendars.service';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Role, User } from '@/module/users/entities/user.entity';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';

@ApiTags('Calendars')
@Controller('organizations/:orgId/calendars')
export class CalendarsController {
  constructor(private readonly calendarService: CalendarsService) {}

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
      createCalendarDto.name,
    );
  }

  @ApiOperation({ summary: 'Get all calendars for an organization' })
  @Auth(
    [Role.User],
    [{ param: 'orgId', type: 'organization', membershipRequired: true }],
  )
  @Get()
  async findAll(@Resource('organization') organization: Organization) {
    return this.calendarService.getCalendars(organization);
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
