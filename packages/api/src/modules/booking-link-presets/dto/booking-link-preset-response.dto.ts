import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { FieldOverride } from '../entities/booking-link-preset.entity';

export class BookingLinkPresetCalendarFormDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  slug: string;
}

export class BookingLinkPresetCreatedByDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;
}

export class BookingLinkPresetResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: BookingLinkPresetCalendarFormDto })
  calendarForm: BookingLinkPresetCalendarFormDto;

  @ApiProperty()
  token: string;

  @ApiProperty()
  label: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  description: string | null;

  @ApiProperty()
  payload: FieldOverride[];

  @ApiPropertyOptional({ type: Date, nullable: true })
  expiresAt: Date | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  maxUses: number | null;

  @ApiProperty()
  useCount: number;

  @ApiProperty()
  isRevoked: boolean;

  @ApiPropertyOptional({ type: Date, nullable: true })
  revokedAt: Date | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  lastUsedAt: Date | null;

  @ApiPropertyOptional({ type: BookingLinkPresetCreatedByDto, nullable: true })
  createdBy: BookingLinkPresetCreatedByDto | null;

  @ApiPropertyOptional({ nullable: true })
  metadata: Record<string, unknown> | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
