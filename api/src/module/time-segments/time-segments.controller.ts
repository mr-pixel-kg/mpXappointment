import { Controller, Get, Put, Body, ParseArrayPipe } from '@nestjs/common';
import { TimeSegmentsService } from './time-segments.service';
import { CreateTimeSegmentDto } from './dto/create-time-segment.dto';
import { TimeSegment } from './entities/time-segment.entity';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Auth } from '@/module/auth/decorators/auth.decorator';
import { Resource } from '@/module/auth/decorators/resource.decorator';
import { Role } from '@/module/users/entities/user.entity';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';

@ApiTags('Time Segments')
@Controller('organizations/:orgId/calendars/:calendarId/time-segments')
export class TimeSegmentsController {
  constructor(private readonly timeSegmentsService: TimeSegmentsService) {}

  @ApiOperation({ summary: 'Replace all time segments for a calendar' })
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
    @Body(new ParseArrayPipe({ items: CreateTimeSegmentDto, whitelist: true }))
    segmentsDto: CreateTimeSegmentDto[],
  ): Promise<TimeSegment[]> {
    return this.timeSegmentsService.replaceAll(
      organization.id,
      calendar.id,
      segmentsDto,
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
}
