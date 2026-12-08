import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CalendarFormFormDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  slug: string;

  @ApiPropertyOptional()
  description: string | null;

  @ApiProperty()
  isActive: boolean;

  @ApiPropertyOptional({ type: String, nullable: true })
  faviconUrl: string | null;
}

export class CalendarFormResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  calendarId: string;

  @ApiProperty({ type: CalendarFormFormDto })
  form: CalendarFormFormDto;

  @ApiProperty()
  slug: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ description: 'Whether appointments booked via this form require confirmation' })
  confirmationRequired: boolean;

  @ApiProperty({
    description:
      'Whether this booking link is promoted to all organization members, even when the calendar is private',
  })
  isPromoted: boolean;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Override for buffer before (minutes). null = inherit calendar.',
  })
  bufferBeforeMin: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Override for buffer after (minutes). null = inherit calendar.',
  })
  bufferAfterMin: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Override for minimum booking notice (minutes). null = inherit calendar.',
  })
  minBookingNoticeMin: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Override for booking horizon (days). null = inherit calendar.',
  })
  maxAdvanceBookingDays: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Override for self-cancellation. null = inherit calendar.',
  })
  allowCancellation: boolean | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Override for cancellation cutoff (minutes). null = inherit calendar.',
  })
  cancellationCutoffMin: number | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
