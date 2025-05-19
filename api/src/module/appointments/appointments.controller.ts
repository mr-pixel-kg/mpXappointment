import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  HttpStatus,
  ValidationPipe,
} from '@nestjs/common';
import { AppointmentsService } from '@/module/appointments/appointments.service';
import { CreateAppointmentDto } from '@/module/appointments/dto/create-appointment.dto';
import { UpdateAppointmentDto } from '@/module/appointments/dto/update-appointment.dto';

import { Organization } from '@/module/organizations/entities/organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { Role } from '@/module/users/entities/user.entity';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { Auth } from '@/module/auth/decorators/auth.decorator';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';

@ApiTags('Appointments')
@Controller('organizations/:orgId/calendars/:calendarId/appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @ApiOperation({ summary: 'Create a new appointment' })
  @Auth(
    [],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Post()
  async create(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
    @Body(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    )
    data: CreateAppointmentDto,
  ) {
    return await this.appointmentsService.create(calendar.id, data);
  }

  @ApiOperation({ summary: 'Get all appointments for a calendar' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Get()
  async findAll(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
  ) {
    return await this.appointmentsService.findAll(calendar.id);
  }

  @ApiOperation({ summary: 'Get appointment by ID' })
  @ApiParam({ name: 'id', description: 'Appointment ID' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Get(':id')
  async findOne(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
    @Param('id') appointmentId: string,
  ) {
    return await this.appointmentsService.findOne(calendar.id, appointmentId);
  }

  @ApiOperation({ summary: 'Update an existing appointment' })
  @ApiParam({ name: 'id', description: 'Appointment ID' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Put(':id')
  async update(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
    @Param('id') appointmentId: string,
    @Body(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    )
    data: UpdateAppointmentDto,
  ) {
    return await this.appointmentsService.update(
      calendar.id,
      appointmentId,
      data,
    );
  }

  @ApiOperation({ summary: 'Delete an appointment' })
  @ApiParam({ name: 'id', description: 'Appointment ID' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Delete(':id')
  async remove(
    @Resource('organization') organization: Organization,
    @Resource('calendar') calendar: Calendar,
    @Param('id') appointmentId: string,
  ) {
    await this.appointmentsService.remove(calendar.id, appointmentId);
    return {
      statusCode: HttpStatus.NO_CONTENT,
      message: 'Appointment deleted',
    };
  }
}
