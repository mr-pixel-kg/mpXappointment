import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Body,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { ApiPaginationQuery } from '@/common/decorators/api-pagination-query.decorator';
import { Paginate, PaginateQuery } from 'nestjs-paginate';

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

  @Get(':calendarId')
  @ApiPaginationQuery()
  async list(
    @Param('calendarId', new ParseUUIDPipe()) calendarId: string,
    @Paginate() query: PaginateQuery,
  ) {
    return this.appointmentsService.list(calendarId, query);
  }
}
