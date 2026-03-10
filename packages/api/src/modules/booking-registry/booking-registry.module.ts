import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Organization } from '../organizations/entities/organization.entity';
import { BookingRegistryController } from './booking-registry.controller';
import { BookingRegistryService } from './booking-registry.service';
import { BookingInstance } from './entities/booking-instance.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BookingInstance, Organization])],
  controllers: [BookingRegistryController],
  providers: [BookingRegistryService],
  exports: [BookingRegistryService],
})
export class BookingRegistryModule {}
