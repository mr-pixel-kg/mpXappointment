import {Body, Controller, Param, ParseUUIDPipe, Post,} from '@nestjs/common';
import {AppointmentsService} from './appointments.service';
import {CreateAppointmentDto} from './dto/create-appointment.dto';
import {Auth} from "@/modules/auth/decorators/auth.decorator";
import {AuthType} from "@/modules/auth/enums/auth-type.enum";

@Auth(AuthType.None)
@Controller('appointments')
export class AppointmentsController {
    constructor(private readonly appointmentsService: AppointmentsService) {}

    @Post(':calendarId')
    async create(
        @Param('calendarId', new ParseUUIDPipe()) calendarId: string,
        @Body() dto: CreateAppointmentDto
    ) {
        return this.appointmentsService.create(calendarId, dto);
    }
}
