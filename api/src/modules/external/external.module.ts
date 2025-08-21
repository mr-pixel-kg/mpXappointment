import { Module } from '@nestjs/common';
import { ExternalService } from './external.service';
import { ExternalController } from './external.controller';
import { BookingService } from './services/booking.service';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegmentsModule } from '@/modules/time-segments/time-segments.module';
import { FormsModule } from '@/modules/forms/forms.module';
import { AppointmentsModule } from '@/modules/appointments/appointments.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Organization, Calendar]),
    TimeSegmentsModule,
    FormsModule,
    AppointmentsModule,
  ],
  providers: [ExternalService, BookingService],
  controllers: [ExternalController],
})
export class ExternalModule {}
