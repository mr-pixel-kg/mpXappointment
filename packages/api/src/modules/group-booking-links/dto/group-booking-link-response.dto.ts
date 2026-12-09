import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { GroupBookingTitleMode } from '../enums/group-booking-title-mode.enum';

export class GroupBookingLinkCalendarDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  slug: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  color: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  avatarUrl: string | null;

  @ApiProperty()
  isActive: boolean;
}

export class GroupBookingLinkHostFormDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  slug: string;

  @ApiProperty()
  formId: string;

  @ApiProperty()
  formName: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ type: GroupBookingLinkCalendarDto })
  calendar: GroupBookingLinkCalendarDto;
}

export class GroupBookingLinkCreatorDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  firstName: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  lastName: string | null;
}

export class GroupBookingLinkResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  token: string;

  @ApiProperty({ type: GroupBookingLinkHostFormDto })
  hostCalendarForm: GroupBookingLinkHostFormDto;

  @ApiProperty({ type: [GroupBookingLinkCalendarDto] })
  participants: GroupBookingLinkCalendarDto[];

  @ApiProperty({ enum: GroupBookingTitleMode })
  titleMode: GroupBookingTitleMode;

  @ApiPropertyOptional({ type: String, nullable: true })
  customTitle: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  description: string | null;

  @ApiProperty()
  showAvatars: boolean;

  @ApiProperty()
  bookingCount: number;

  @ApiPropertyOptional({ type: Date, nullable: true })
  lastBookedAt: Date | null;

  @ApiPropertyOptional({ type: GroupBookingLinkCreatorDto, nullable: true })
  createdBy: GroupBookingLinkCreatorDto | null;

  @ApiProperty()
  canManage: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
