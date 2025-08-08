import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Body,
  Delete,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { ApiPaginationQuery } from '@/common/decorators/api-pagination-query.decorator';
import { Paginate, PaginateQuery } from 'nestjs-paginate';
import { RequireContributorRole } from '@/modules/calendars/decorators/contributor-role.decorator';
import { ContributorRole } from '@/modules/calendars/entities/contributor.entity';

@Auth(AuthType.None)
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post(':calendarId')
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
  async confirmAppointment(@Param('token') token: string) {
    return this.appointmentsService.confirmAppointment(token);
  }

  @Delete('confirm/:token')
  @Auth(AuthType.None)
  async declineAppointment(@Param('token') token: string) {
    await this.appointmentsService.declineAppointment(token);
    return { message: 'Appointment declined successfully' };
  }
}
