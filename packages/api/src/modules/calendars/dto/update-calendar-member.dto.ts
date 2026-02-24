import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';

export class UpdateCalendarMemberDto {
  @ApiProperty({ enum: CalendarRole })
  @IsEnum(CalendarRole)
  role: CalendarRole;
}
