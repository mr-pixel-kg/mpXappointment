import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';

export class CalendarResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Team Meetings' })
  name: string;

  @ApiPropertyOptional({ example: 'Weekly team sync meetings' })
  description: string | null;

  @ApiPropertyOptional({ example: '#FF5733' })
  color: string | null;

  @ApiProperty({ enum: CalendarVisibility, example: CalendarVisibility.PRIVATE })
  visibility: CalendarVisibility;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  organizationId: string;

  @ApiPropertyOptional({
    enum: CalendarRole,
    description: "Current user's role in this calendar (null if org-visible but not a member)",
  })
  role?: CalendarRole | null;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt: Date;
}
