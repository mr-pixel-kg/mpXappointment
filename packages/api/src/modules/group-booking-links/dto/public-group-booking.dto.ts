import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, Max, Min } from 'class-validator';

import {
  PublicBookingFormResponseDto,
  PublicBookingSubmissionResponseDto,
} from '../../calendars/dto/public-booking.dto';
import { GroupBookingTitleMode } from '../enums/group-booking-title-mode.enum';

export class PublicGroupAvailabilityQueryDto {
  @ApiProperty({ example: '2025-01-15', type: String, format: 'date' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ example: '2025-01-21', type: String, format: 'date' })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({
    description:
      'Slot duration in minutes. Must be one of the durations the host form offers. Defaults to 30 when allowed, otherwise the shortest allowed duration.',
    example: 30,
    type: Number,
    minimum: 5,
    maximum: 480,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(480)
  slotDuration?: number;
}

export class PublicGroupMemberDto {
  @ApiProperty()
  name: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ type: String, nullable: true })
  color: string | null;

  @ApiProperty()
  isHost: boolean;
}

export class PublicGroupInfoDto {
  @ApiProperty({ enum: GroupBookingTitleMode })
  titleMode: GroupBookingTitleMode;

  @ApiProperty({ type: String, nullable: true })
  customTitle: string | null;

  @ApiProperty({ type: String, nullable: true })
  description: string | null;

  @ApiProperty()
  showAvatars: boolean;

  @ApiProperty({ type: [PublicGroupMemberDto], description: 'Host calendar first' })
  members: PublicGroupMemberDto[];
}

export class PublicGroupBookingResponseDto extends PublicBookingFormResponseDto {
  @ApiProperty()
  token: string;

  @ApiProperty({ type: PublicGroupInfoDto })
  group: PublicGroupInfoDto;
}

export class PublicGroupBookingSubmissionResponseDto extends PublicBookingSubmissionResponseDto {
  @ApiProperty()
  groupId: string;
}
