import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus, ParseArrayPipe,
} from '@nestjs/common';
import { TimeSegmentsService } from './time-segments.service';
import { CreateTimeSegmentDto } from './dto/create-time-segment.dto';
import { UpdateTimeSegmentDto } from './dto/update-time-segment.dto';
import { TimeSegment } from './entities/time-segment.entity';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Auth } from '@/module/auth/decorators/auth.decorator';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { Role } from '@/module/users/entities/user.entity';
import {Organization} from "@/module/organizations/entities/organization.entity";
import {Calendar} from "@/module/calendars/entities/calendar.entity";

@ApiTags('Time Segments')
@Controller('organizations/:orgId/calendars/:calendarId/time-segments')
export class TimeSegmentsController {
  constructor(private readonly timeSegmentsService: TimeSegmentsService) {}

  @ApiOperation({ summary: 'Create a time segment' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )

  @Put('bulk')
  async replaceAll(
      @Resource('organization') organization: Organization,
      @Resource('calendar') calendar: Calendar,
      @Body(new ParseArrayPipe({ items: CreateTimeSegmentDto, whitelist: true })) segmentsDto: CreateTimeSegmentDto[],
  ): Promise<TimeSegment[]> {
    return this.timeSegmentsService.replaceAll(organization.id, calendar.id, segmentsDto);
  }
  @Post()
  async create(
    @Resource('organization') organization: any,
    @Resource('calendar') calendar: any,
    @Body() createDto: CreateTimeSegmentDto,
  ): Promise<TimeSegment> {
    return this.timeSegmentsService.create(
      organization.id,
      calendar.id,
      createDto,
    );
  }

  @ApiOperation({ summary: 'Get all time segments' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Get()
  async findAll(
    @Resource('organization') organization: any,
    @Resource('calendar') calendar: any,
  ): Promise<TimeSegment[]> {
    return this.timeSegmentsService.findAll(organization.id, calendar.id);
  }

  @ApiOperation({ summary: 'Get a time segment by ID' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Get(':timeSegmentId')
  async findOne(
    @Resource('organization') organization: any,
    @Resource('calendar') calendar: any,
    @Param('timeSegmentId') timeSegmentId: string,
  ): Promise<TimeSegment | null> {
    return this.timeSegmentsService.findById(timeSegmentId);
  }

  @ApiOperation({ summary: 'Update a time segment' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Put(':timeSegmentId')
  async update(
    @Resource('organization') organization: any,
    @Resource('calendar') calendar: any,
    @Param('timeSegmentId') timeSegmentId: string,
    @Body() updateDto: UpdateTimeSegmentDto,
  ): Promise<TimeSegment | null> {
    return this.timeSegmentsService.update(
      organization.id,
      calendar.id,
      timeSegmentId,
      updateDto,
    );
  }
  @ApiOperation({ summary: 'Replace all time segments for a calendar' })
  @Auth(
      [Role.User],
      [
        { param: 'orgId', type: 'organization', membershipRequired: true },
        { param: 'calendarId', type: 'calendar' },
      ],
  )


  @ApiOperation({ summary: 'Delete a time segment' })
  @Auth(
    [Role.User],
    [
      { param: 'orgId', type: 'organization', membershipRequired: true },
      { param: 'calendarId', type: 'calendar' },
    ],
  )
  @Delete(':timeSegmentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('timeSegmentId') timeSegmentId: string): Promise<void> {
    return this.timeSegmentsService.remove(timeSegmentId);
  }
}
