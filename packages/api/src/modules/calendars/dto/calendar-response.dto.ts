import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import { MediaResponseDto } from '../../media/dto/media-response.dto';
import { TagResponseDto } from '../../tags/dto/tag-response.dto';
import { CalendarMemberPreviewDto } from './calendar-member-preview.dto';

export class CalendarResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Team Meetings' })
  name: string;

  @ApiProperty({ example: 'team-meetings' })
  slug: string;

  @ApiPropertyOptional({ example: 'Weekly team sync meetings' })
  description: string | null;

  @ApiPropertyOptional({ example: '#FF5733' })
  color: string | null;

  @ApiProperty({ enum: CalendarVisibility, example: CalendarVisibility.PRIVATE })
  visibility: CalendarVisibility;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: 'Europe/Berlin', description: 'IANA timezone identifier' })
  timezone: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  organizationId: string;

  @ApiPropertyOptional({
    enum: CalendarRole,
    description: "Current user's role in this calendar (null if org-visible but not a member)",
  })
  role?: CalendarRole | null;

  @ApiPropertyOptional({
    enum: CalendarRole,
    description:
      "Current user's effective access level on this calendar, including org owner/admin and org-visibility access (null if no access)",
  })
  accessRole?: CalendarRole | null;

  @ApiPropertyOptional({
    type: [CalendarMemberPreviewDto],
    description: 'Preview of calendar members (limited to first 5)',
  })
  members?: CalendarMemberPreviewDto[];

  @ApiPropertyOptional({
    example: 0,
    description:
      'Number of active booking links promoted to all organization members (list endpoint only)',
  })
  promotedLinkCount?: number;

  @ApiPropertyOptional({ type: [TagResponseDto], description: 'Tags assigned to this calendar' })
  tags?: TagResponseDto[];

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  avatar?: MediaResponseDto | null;

  @ApiProperty({ example: 0, description: 'Buffer minutes before each appointment' })
  bufferBeforeMin: number;

  @ApiProperty({ example: 0, description: 'Buffer minutes after each appointment' })
  bufferAfterMin: number;

  @ApiProperty({ example: 0, description: 'Minimum booking notice in minutes' })
  minBookingNoticeMin: number;

  @ApiPropertyOptional({
    example: 60,
    nullable: true,
    description: 'Booking horizon in days. null = no limit.',
  })
  maxAdvanceBookingDays: number | null;

  @ApiProperty({ example: true })
  allowCancellation: boolean;

  @ApiPropertyOptional({
    example: 60,
    nullable: true,
    description: 'Self-cancel cutoff in minutes before start. null = anytime before start.',
  })
  cancellationCutoffMin: number | null;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt: Date;
}
