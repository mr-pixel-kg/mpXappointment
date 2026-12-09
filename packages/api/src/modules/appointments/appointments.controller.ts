import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveCalendar } from '../../common/decorators/active-calendar.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { Calendar } from '../calendars/entities/calendar.entity';
import { AppointmentsService } from './appointments.service';
import { AppointmentQueryDto } from './dto/appointment-query.dto';
import { AppointmentGroupDto, AppointmentResponseDto } from './dto/appointment-response.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { PaginatedAppointmentResponseDto } from './dto/paginated-appointment-response.dto';
import { Appointment } from './entities/appointment.entity';
import { orderedGroupMembers, resolveGroupTitle } from './utils/group-members';

@ApiTags('Appointments')
@ApiBearerAuth('access_token')
@Controller('organizations/:organizationId/calendars/:calendarId/appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  private toResponse(appointment: Appointment): AppointmentResponseDto {
    return {
      id: appointment.id,
      calendarId: appointment.calendar?.id ?? '',
      start: appointment.start,
      end: appointment.end,
      timeKind: appointment.timeKind,
      startDate: appointment.startDate,
      endDate: appointment.endDate,
      status: appointment.status,
      attendeeInfo: appointment.attendeeInfo,
      submissionId: appointment.formSubmission?.id ?? null,
      cancellationReason: appointment.cancellationReason,
      confirmedAt: appointment.confirmedAt,
      cancelledAt: appointment.cancelledAt,
      createdAt: appointment.createdAt,
      updatedAt: appointment.updatedAt,
      group: this.toGroupResponse(appointment),
    };
  }

  private toGroupResponse(appointment: Appointment): AppointmentGroupDto | null {
    if (!appointment.group || !appointment.groupRole) {
      return null;
    }

    return {
      id: appointment.group.id,
      role: appointment.groupRole,
      linkId: appointment.group.groupBookingLink?.id ?? null,
      title: resolveGroupTitle(appointment),
      members: orderedGroupMembers(appointment).map((member) => ({
        appointmentId: member.id,
        calendarId: member.calendar?.id ?? '',
        calendarName: member.calendar?.name ?? '',
        role: member.groupRole ?? appointment.groupRole!,
        status: member.status,
      })),
    };
  }

  @Get()
  @RequirePermissions(['calendar:calendar.read'])
  @ApiOperation({ summary: 'List Appointments' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of appointments',
    type: PaginatedAppointmentResponseDto,
  })
  async findAll(
    @ActiveCalendar('calendar') calendar: Calendar,
    @Query() query: AppointmentQueryDto,
  ): Promise<PaginatedAppointmentResponseDto> {
    const result = await this.appointmentsService.findByCalendarPaginated(calendar.id, query);

    return {
      items: result.items.map((a) => this.toResponse(a)),
      meta: result.meta,
    };
  }

  @Get(':appointmentId')
  @RequirePermissions(['calendar:calendar.read'])
  @ApiOperation({ summary: 'Get Appointment' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'appointmentId', description: 'Appointment ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Appointment details',
    type: AppointmentResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Appointment not found' })
  async findOne(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
  ): Promise<AppointmentResponseDto> {
    const appointment = await this.appointmentsService.findById(appointmentId);
    return this.toResponse(appointment);
  }

  @Post(':appointmentId/confirm')
  @RequirePermissions(['calendar:calendar.update'])
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm Appointment' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'appointmentId', description: 'Appointment ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Appointment confirmed',
    type: AppointmentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Cannot confirm appointment' })
  @ApiResponse({ status: 404, description: 'Appointment not found' })
  async confirm(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @ActiveUser() user: ActiveUserData,
  ): Promise<AppointmentResponseDto> {
    const appointment = await this.appointmentsService.confirm(appointmentId, user.userId);
    return this.toResponse(appointment);
  }

  @Post(':appointmentId/cancel')
  @RequirePermissions(['calendar:calendar.update'])
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel Appointment' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID', format: 'uuid' })
  @ApiParam({ name: 'calendarId', description: 'Calendar ID', format: 'uuid' })
  @ApiParam({ name: 'appointmentId', description: 'Appointment ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Appointment cancelled',
    type: AppointmentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Cannot cancel appointment' })
  @ApiResponse({ status: 404, description: 'Appointment not found' })
  async cancel(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: CancelAppointmentDto,
  ): Promise<AppointmentResponseDto> {
    const appointment = await this.appointmentsService.cancel(
      appointmentId,
      user.userId,
      dto.reason,
    );
    return this.toResponse(appointment);
  }
}
