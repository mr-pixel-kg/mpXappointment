import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { TimeSegmentsService } from './time-segments.service';
import { CreateTimeSegmentDto } from './dto/create-time-segment.dto';
import { UpdateTimeSegmentDto } from './dto/update-time-segment.dto';
import { TimeSegment } from './entities/time-segment.entity';

@Controller('organizations/:orgId/calendars/:calendarId/time-segments')
export class TimeSegmentsController {
  constructor(private readonly timeSegmentsService: TimeSegmentsService) {}

  @Post()
  async create(
    @Param('orgId') orgId: string,
    @Param('calendarId') calendarId: string,
    @Body() createDto: CreateTimeSegmentDto,
  ): Promise<TimeSegment> {
    return this.timeSegmentsService.create(orgId, calendarId, createDto);
  }

  @Get()
  async findAll(
    @Param('orgId') orgId: string,
    @Param('calendarId') calendarId: string,
  ): Promise<TimeSegment[]> {
    return this.timeSegmentsService.findAll(orgId, calendarId);
  }

  @Get(':timeSegmentId')
  async findOne(
    @Param('orgId') orgId: string,
    @Param('calendarId') calendarId: string,
    @Param('timeSegmentId') timeSegmentId: string,
  ): Promise<TimeSegment> {
    return this.timeSegmentsService.findOne(orgId, calendarId, timeSegmentId);
  }

  @Put(':timeSegmentId')
  async update(
    @Param('orgId') orgId: string,
    @Param('calendarId') calendarId: string,
    @Param('timeSegmentId') timeSegmentId: string,
    @Body() updateDto: UpdateTimeSegmentDto,
  ): Promise<TimeSegment> {
    return this.timeSegmentsService.update(
      orgId,
      calendarId,
      timeSegmentId,
      updateDto,
    );
  }

  @Delete(':timeSegmentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('orgId') orgId: string,
    @Param('calendarId') calendarId: string,
    @Param('timeSegmentId') timeSegmentId: string,
  ): Promise<void> {
    return this.timeSegmentsService.remove(orgId, calendarId, timeSegmentId);
  }
}
