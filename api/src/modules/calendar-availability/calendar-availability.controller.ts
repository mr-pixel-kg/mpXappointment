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
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ActiveCalendar } from '../../common/decorators/active-calendar.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarAvailabilityService } from './calendar-availability.service';
import { AvailabilityScheduleResponseDto } from './dto/availability-schedule-response.dto';
import { BulkSetAvailabilitySchedulesDto } from './dto/bulk-set-availability-schedules.dto';
import { CreateAvailabilityScheduleDto } from './dto/create-availability-schedule.dto';
import { UpdateAvailabilityScheduleDto } from './dto/update-availability-schedule.dto';

@ApiTags('Calendar Availability')
@ApiBearerAuth('access_token')
@Controller('organizations/:id/calendars/:calendarId/availability')
export class CalendarAvailabilityController {
  constructor(private readonly availabilityService: CalendarAvailabilityService) {}

  @Get('schedules')
  @RequirePermissions(['calendar:availability.read'])
  @ApiOperation({ summary: 'List weekly availability schedules' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'List of availability schedules',
    type: [AvailabilityScheduleResponseDto],
  })
  async getSchedules(
    @ActiveCalendar('calendar') calendar: Calendar,
  ): Promise<AvailabilityScheduleResponseDto[]> {
    return this.availabilityService.getSchedules(calendar.id);
  }

  @Post('schedules')
  @RequirePermissions(['calendar:availability.manage'])
  @ApiOperation({ summary: 'Create availability schedule' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: CreateAvailabilityScheduleDto })
  @ApiResponse({
    status: 201,
    description: 'Schedule created',
    type: AvailabilityScheduleResponseDto,
  })
  async createSchedule(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: CreateAvailabilityScheduleDto,
  ): Promise<AvailabilityScheduleResponseDto> {
    return this.availabilityService.createSchedule(calendar.id, activeUser.userId, dto);
  }

  @Put('schedules/bulk')
  @RequirePermissions(['calendar:availability.manage'])
  @ApiOperation({ summary: 'Bulk set all schedules (replaces existing)' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: BulkSetAvailabilitySchedulesDto })
  @ApiResponse({
    status: 200,
    description: 'Schedules replaced',
    type: [AvailabilityScheduleResponseDto],
  })
  async bulkSetSchedules(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: BulkSetAvailabilitySchedulesDto,
  ): Promise<AvailabilityScheduleResponseDto[]> {
    return this.availabilityService.bulkSetSchedules(calendar.id, activeUser.userId, dto);
  }

  @Patch('schedules/:scheduleId')
  @RequirePermissions(['calendar:availability.manage'])
  @ApiOperation({ summary: 'Update availability schedule' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'scheduleId', description: 'Schedule ID', format: 'uuid' })
  @ApiBody({ type: UpdateAvailabilityScheduleDto })
  @ApiResponse({
    status: 200,
    description: 'Schedule updated',
    type: AvailabilityScheduleResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Schedule not found' })
  async updateSchedule(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateAvailabilityScheduleDto,
  ): Promise<AvailabilityScheduleResponseDto> {
    return this.availabilityService.updateSchedule(calendar.id, scheduleId, activeUser.userId, dto);
  }

  @Delete('schedules/:scheduleId')
  @RequirePermissions(['calendar:availability.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete availability schedule' })
  @ApiParam({ name: 'id', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'scheduleId', description: 'Schedule ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Schedule deleted' })
  @ApiResponse({ status: 404, description: 'Schedule not found' })
  async deleteSchedule(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.availabilityService.deleteSchedule(calendar.id, scheduleId, activeUser.userId);
  }
}
