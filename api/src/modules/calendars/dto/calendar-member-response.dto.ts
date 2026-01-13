import { ApiProperty } from '@nestjs/swagger';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class CalendarMemberResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  calendarId: string;

  @ApiProperty({ type: () => UserResponseDto })
  user: UserResponseDto;

  @ApiProperty({ enum: CalendarRole, example: CalendarRole.EDITOR })
  role: CalendarRole;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  updatedAt: Date;
}
