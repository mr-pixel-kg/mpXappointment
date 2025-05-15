import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CalendarsService } from '@/module/calendars/calendars.service';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { User } from '@/module/users/entities/user.entity';
import { Auth, GetUser } from '@/module/auth/decorator/auth.decorator';

@Auth('User')
@ApiTags('Calendars')
@Controller('organizations/:orgId/calendars')
export class CalendarsController {
  constructor(private readonly calendarService: CalendarsService) {}

  @ApiOperation({ summary: 'Create a calendar for an organization' })
  @ApiParam({ name: 'orgId', type: String, description: 'Organization ID' })
  @Post()
  async create(
      @Param('orgId', new ParseUUIDPipe()) orgId: string,
      @Body() createCalendarDto: CreateCalendarDto,
      @GetUser() user: User,
  ) {
    return this.calendarService.createCalendar(
        orgId,
        user.id,
        createCalendarDto.name,
    );
  }

  @ApiOperation({ summary: 'Get all calendars for an organization' })
  @ApiParam({ name: 'orgId', type: String, description: 'Organization ID' })
  @Get()
  async findAll(@Param('orgId', new ParseUUIDPipe()) orgId: string) {
    return this.calendarService.getCalendars(orgId);
  }

  @ApiOperation({ summary: 'Get calendar by Id' })
  @ApiParam({ name: 'orgId', type: String, description: 'Organization ID' })
  @ApiParam({ name: 'calendarId', type: String, description: 'Calendar ID' })
  @Get(':calendarId')
  async findById(
      @Param('orgId', new ParseUUIDPipe()) orgId: string,
      @Param('calendarId', new ParseUUIDPipe()) calendarId: string,
  ) {
    return this.calendarService.getCalendarById(orgId, calendarId);
  }

  @ApiOperation({ summary: 'Update a calendar' })
  @ApiParam({ name: 'orgId', type: String, description: 'Organization ID' })
  @ApiParam({ name: 'calendarId', type: String, description: 'Calendar ID' })
  @Patch(':calendarId')
  async update(
      @Param('orgId', new ParseUUIDPipe()) orgId: string,
      @Param('calendarId', new ParseUUIDPipe()) calendarId: string,
      @Body() updateCalendarDto: UpdateCalendarDto,
  ) {
    return this.calendarService.updateCalendar(
        orgId,
        calendarId,
        updateCalendarDto,
    );
  }

  @ApiOperation({ summary: 'Delete a calendar' })
  @ApiParam({ name: 'orgId', type: String, description: 'Organization ID' })
  @ApiParam({ name: 'calendarId', type: String, description: 'Calendar ID' })
  @Delete(':calendarId')
  async remove(
      @Param('orgId', new ParseUUIDPipe()) orgId: string,
      @Param('calendarId', new ParseUUIDPipe()) calendarId: string,
      @GetUser() user: User,
  ) {
    await this.calendarService.deleteCalendar(orgId, calendarId, user.id);
    return { message: 'Calendar deleted' };
  }
}
