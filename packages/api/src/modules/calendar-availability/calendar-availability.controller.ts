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
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ActiveCalendar } from '../../common/decorators/active-calendar.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Calendar } from '../calendars/entities/calendar.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { CalendarAvailabilityService } from './calendar-availability.service';
import {
  CreateOverrideDto,
  GetOverridesQueryDto,
  OverrideResponseDto,
  UpdateOverrideDto,
} from './dto/availability-override.dto';
import {
  BulkSetSchedulesDto,
  CreateScheduleDto,
  ScheduleResponseDto,
} from './dto/availability-schedule.dto';

@ApiTags('Calendar Availability')
@ApiBearerAuth('access_token')
@Controller('organizations/:organizationId/calendars/:calendarId/availability')
export class CalendarAvailabilityController {
  constructor(private readonly availabilityService: CalendarAvailabilityService) {}

  @Get('schedules')
  @RequirePermissions(['calendar:availability.read'])
  @ApiOperation({ summary: 'List schedules' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'List of availability schedules',
    type: [ScheduleResponseDto],
  })
  async getSchedules(
    @ActiveCalendar('calendar') calendar: Calendar,
  ): Promise<ScheduleResponseDto[]> {
    return this.availabilityService.getSchedules(calendar.id);
  }

  @Post('schedules')
  @RequirePermissions(['calendar:availability.manage'])
  @ApiOperation({ summary: 'Create schedule' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: CreateScheduleDto })
  @ApiResponse({
    status: 201,
    description: 'Schedule created',
    type: ScheduleResponseDto,
  })
  async createSchedule(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: CreateScheduleDto,
  ): Promise<ScheduleResponseDto> {
    return this.availabilityService.createSchedule(calendar.id, activeUser.userId, dto);
  }

  @Put('schedules/bulk')
  @RequirePermissions(['calendar:availability.manage'])
  @ApiOperation({ summary: 'Bulk set schedules' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: BulkSetSchedulesDto })
  @ApiResponse({
    status: 200,
    description: 'Schedules replaced',
    type: [ScheduleResponseDto],
  })
  async bulkSetSchedules(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: BulkSetSchedulesDto,
  ): Promise<ScheduleResponseDto[]> {
    return this.availabilityService.bulkSetSchedules(calendar.id, activeUser.userId, dto);
  }

  @Delete('schedules/:scheduleId')
  @RequirePermissions(['calendar:availability.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete schedule' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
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

  @Get('overrides')
  @RequirePermissions(['calendar:availability.read'])
  @ApiOperation({ summary: 'List overrides' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Filter by start date (YYYY-MM-DD)',
  })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter by end date (YYYY-MM-DD)' })
  @ApiResponse({
    status: 200,
    description: 'List of availability overrides',
    type: [OverrideResponseDto],
  })
  async getOverrides(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Query() query: GetOverridesQueryDto,
  ): Promise<OverrideResponseDto[]> {
    return this.availabilityService.getOverrides(calendar.id, query);
  }

  @Post('overrides')
  @RequirePermissions(['calendar:availability.manage'])
  @ApiOperation({ summary: 'Create override' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiBody({ type: CreateOverrideDto })
  @ApiResponse({
    status: 201,
    description: 'Override created',
    type: OverrideResponseDto,
  })
  async createOverride(
    @ActiveCalendar('calendar') calendar: Calendar,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: CreateOverrideDto,
  ): Promise<OverrideResponseDto> {
    return this.availabilityService.createOverride(calendar.id, activeUser.userId, dto);
  }

  @Patch('overrides/:overrideId')
  @RequirePermissions(['calendar:availability.manage'])
  @ApiOperation({ summary: 'Update override' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'overrideId', description: 'Override ID', format: 'uuid' })
  @ApiBody({ type: UpdateOverrideDto })
  @ApiResponse({
    status: 200,
    description: 'Override updated',
    type: OverrideResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Override not found' })
  async updateOverride(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('overrideId', ParseUUIDPipe) overrideId: string,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateOverrideDto,
  ): Promise<OverrideResponseDto> {
    return this.availabilityService.updateOverride(calendar.id, overrideId, activeUser.userId, dto);
  }

  @Delete('overrides/:overrideId')
  @RequirePermissions(['calendar:availability.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete override' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'overrideId', description: 'Override ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Override deleted' })
  @ApiResponse({ status: 404, description: 'Override not found' })
  async deleteOverride(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Param('overrideId', ParseUUIDPipe) overrideId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.availabilityService.deleteOverride(calendar.id, overrideId, activeUser.userId);
  }
}
