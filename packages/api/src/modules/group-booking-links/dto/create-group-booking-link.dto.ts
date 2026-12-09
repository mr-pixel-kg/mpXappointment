import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import { GroupBookingTitleMode } from '../enums/group-booking-title-mode.enum';

export const MAX_GROUP_PARTICIPANTS = 10;

export class CreateGroupBookingLinkDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  hostCalendarFormId: string;

  @ApiProperty({ type: [String], minItems: 1, maxItems: MAX_GROUP_PARTICIPANTS })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_GROUP_PARTICIPANTS)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  participantCalendarIds: string[];

  @ApiPropertyOptional({ enum: GroupBookingTitleMode })
  @IsOptional()
  @IsEnum(GroupBookingTitleMode)
  titleMode?: GroupBookingTitleMode;

  @ApiPropertyOptional({ maxLength: 200, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(({ value }: { value: string | null }) => value?.trim() ?? value)
  customTitle?: string | null;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }: { value: string | null }) => value?.trim() ?? value)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  showAvatars?: boolean;
}
