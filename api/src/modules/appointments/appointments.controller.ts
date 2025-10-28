import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Body,
  Delete,
  HttpCode,
  HttpStatus,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { Appointment } from './entities/appointment.entity';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { ActiveUser } from '@/modules/auth/decorators/active-user.decorator';
import { User } from '@/modules/users/entities/user.entity';
import { ApiPaginationQuery } from '@/common/decorators/api-pagination-query.decorator';
import { extractClientIp } from '@/common/utils/ip-extraction.util';
import { Paginate, PaginateQuery } from 'nestjs-paginate';
import { RequireContributorRole } from '@/modules/calendars/decorators/contributor-role.decorator';
import { ContributorRole } from '@/modules/calendars/entities/contributor.entity';
import { AppointmentPluginSyncService } from './services/appointment-plugin-sync.service';

@ApiTags('Appointments')
@Auth(AuthType.None)
@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly appointmentsService: AppointmentsService,
    private readonly appointmentSyncService: AppointmentPluginSyncService,
  ) {}

  @Post(':calendarId')
  @ApiOperation({
    summary: 'Create a new appointment',
    description:
      'Creates an appointment for the specified calendar. Use formSubmissionId if the appointment is based on a form submission.',
  })
  @ApiParam({ name: 'calendarId', description: 'Calendar UUID' })
  @ApiBody({ type: CreateAppointmentDto })
  @ApiResponse({
    status: 201,
    description: 'Appointment created successfully',
    type: Appointment,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid data or validation error',
  })
  @ApiResponse({
    status: 404,
    description: 'Calendar not found',
  })
  async create(
    @Param('calendarId', new ParseUUIDPipe()) calendarId: string,
    @Body() dto: CreateAppointmentDto,
  ) {
    return this.appointmentsService.create(calendarId, dto);
  }

  @Auth(AuthType.Bearer)
  @Get(':calendarId')
  @RequireContributorRole(ContributorRole.CONTRIBUTOR)
  @ApiPaginationQuery()
  async list(
    @Param('calendarId', new ParseUUIDPipe()) calendarId: string,
    @Paginate() query: PaginateQuery,
  ) {
    return this.appointmentsService.list(calendarId, query);
  }
  @Get('confirm/:token')
  @Auth(AuthType.None)
  async getConfirmationStatus(@Param('token') token: string) {
    return this.appointmentsService.getConfirmationStatus(token);
  }

  @Post('confirm/:token')
  @Auth(AuthType.None)
  async confirmAppointment(
    @Param('token') token: string,
    @Req() request: Request,
  ) {
    const ipAddress = extractClientIp(request);
    return this.appointmentsService.confirmAppointment(token, ipAddress);
  }

  @Delete('confirm/:token')
  @Auth(AuthType.None)
  async declineAppointment(@Param('token') token: string) {
    await this.appointmentsService.declineAppointment(token);
    return { message: 'Appointment declined successfully' };
  }

  @Get('cancel/:appointmentId')
  @Auth(AuthType.Bearer, AuthType.None)
  @ApiOperation({
    summary: 'Get appointment details for cancellation',
    description:
      'Get appointment details for cancellation. Can be accessed with cancellation token (unauthenticated) or Bearer token (authenticated user with contributor access).',
  })
  @ApiParam({ name: 'appointmentId', description: 'Appointment UUID' })
  async getAppointmentForCancellation(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Query('token') cancellationToken?: string,
    @ActiveUser() user?: User,
  ) {
    return this.appointmentsService.getAppointmentForCancellation(
      appointmentId,
      cancellationToken,
      user?.id,
    );
  }

  @Post('cancel/:appointmentId')
  @Auth(AuthType.Bearer, AuthType.None)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel an appointment',
    description:
      'Cancel an appointment. Can be used with a cancellation token (unauthenticated) or with Bearer authentication (authenticated user with contributor access).',
  })
  @ApiParam({ name: 'appointmentId', description: 'Appointment UUID' })
  @ApiBody({ type: CancelAppointmentDto })
  async cancelAppointment(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Body() cancelDto: CancelAppointmentDto,
    @ActiveUser() user?: User,
  ) {
    await this.appointmentsService.cancelAppointment(
      appointmentId,
      cancelDto.cancellationToken,
      cancelDto.cancellationReason,
      user?.id,
    );
    return { message: 'Appointment cancelled successfully' };
  }

  @Post('sync/reset/:organizationId/:pluginName')
  @ApiOperation({
    summary: 'Reset all sync records for a plugin',
    description:
      'Deletes all sync records for a plugin/organization to force fresh external ID creation',
  })
  @ApiParam({ name: 'organizationId', description: 'Organization UUID' })
  @ApiParam({
    name: 'pluginName',
    description: 'Plugin name (e.g., kerio-exchange)',
  })
  @ApiResponse({
    status: 200,
    description: 'Reset completed successfully',
    schema: {
      type: 'object',
      properties: {
        deleted: { type: 'number' },
        message: { type: 'string' },
      },
    },
  })
  @HttpCode(HttpStatus.OK)
  async resetSyncRecords(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('pluginName') pluginName: string,
  ): Promise<{ deleted: number; message: string }> {
    const deleted = await this.appointmentSyncService.deleteAllSyncRecords(
      pluginName,
      organizationId,
    );

    return {
      deleted,
      message: `Reset ${deleted} sync records for ${pluginName}. Fresh external IDs will be created on next sync.`,
    };
  }
}
