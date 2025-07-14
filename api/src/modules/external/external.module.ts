import { Module } from '@nestjs/common';
import { ExternalService } from './external.service';
import { ExternalController } from './external.controller';
import {Organization} from "@/modules/organizations/entities/organization.entity";
import {TypeOrmModule} from "@nestjs/typeorm";
import {Calendar} from "@/modules/calendars/entities/calendar.entity";
import {TimeSegmentsService} from "@/modules/time-segments/time-segments.service";
import {TimeSegment} from "@/modules/time-segments/entities/time-segment.entity";
import {TimeSegmentsModule} from "@/modules/time-segments/time-segments.module";

@Module({
imports: [TypeOrmModule.forFeature([Organization, Calendar]), TimeSegmentsModule],
  providers: [ExternalService],
  controllers: [ExternalController]
})
export class ExternalModule {}
