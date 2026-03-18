import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CalendarsModule } from '../calendars/calendars.module';
import { BookingLinkPresetsController } from './booking-link-presets.controller';
import { BookingLinkPresetsService } from './booking-link-presets.service';
import { BookingLinkPreset } from './entities/booking-link-preset.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BookingLinkPreset]), forwardRef(() => CalendarsModule)],
  controllers: [BookingLinkPresetsController],
  providers: [BookingLinkPresetsService],
  exports: [BookingLinkPresetsService],
})
export class BookingLinkPresetsModule {}
