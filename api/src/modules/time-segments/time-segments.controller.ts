import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { TimeSegmentsService } from './time-segments.service';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { RequiredMembershipRole } from '@/modules/memberships/decorators/membership-role.decorator';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { TimeSegmentDto } from '@/modules/time-segments/dto/time-segment.dto';
import { ApiBody } from '@nestjs/swagger';
import { RequireContributorRole } from '@/modules/calendars/decorators/contributor-role.decorator';
import { ContributorRole } from '@/modules/calendars/entities/contributor.entity';

@Auth(AuthType.Bearer)
@Controller('time-segments')
export class TimeSegmentsController {
  constructor(private readonly timeSegmentsService: TimeSegmentsService) {}

  @RequiredMembershipRole(MembershipRole.MEMBER)
  @RequireContributorRole(ContributorRole.MANAGER)
  @Put(':calendarId')
  @ApiBody({
    type: [TimeSegmentDto],
    description: 'Array of time segment DTOs',
  })
  bulkUpdate(
    @Param('calendarId') calendarId: string,
    @Body() dto: TimeSegmentDto[],
  ) {
    return this.timeSegmentsService.bulkUpdate(calendarId, dto);
  }

  @RequiredMembershipRole(MembershipRole.MEMBER)
  @Get(':calendarId')
  findAllByCalendar(@Param('calendarId') calendarId: string) {
    return this.timeSegmentsService.findAllByCalendar(calendarId);
  }
}
