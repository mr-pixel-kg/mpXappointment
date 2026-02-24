import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';

export class AddCalendarMemberDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ enum: CalendarRole, default: CalendarRole.VIEWER })
  @IsEnum(CalendarRole)
  @IsOptional()
  role?: CalendarRole = CalendarRole.VIEWER;
}
