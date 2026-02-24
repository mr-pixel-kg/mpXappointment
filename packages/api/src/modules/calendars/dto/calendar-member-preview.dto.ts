import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';

export class CalendarMemberPreviewUserDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiPropertyOptional({
    example: { url: 'https://cdn.example.com/avatars/user.webp' },
    nullable: true,
  })
  avatar?: { url: string } | null;
}

export class CalendarMemberPreviewDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ enum: CalendarRole, example: CalendarRole.OWNER })
  role: CalendarRole;

  @ApiProperty({ type: () => CalendarMemberPreviewUserDto })
  user: CalendarMemberPreviewUserDto;
}
