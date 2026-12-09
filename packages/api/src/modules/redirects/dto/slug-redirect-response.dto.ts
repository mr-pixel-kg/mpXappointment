import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { SlugRedirectOrigin, SlugRedirectSegment } from '../entities/slug-redirect.entity';

export enum SlugRedirectTargetType {
  ORGANIZATION = 'organization',
  CALENDAR = 'calendar',
  CALENDAR_FORM = 'calendar_form',
  FORM = 'form',
}

export class SlugRedirectScopeDto {
  @ApiProperty({ format: 'uuid' })
  calendarId: string;

  @ApiProperty()
  calendarName: string;

  @ApiProperty()
  calendarSlug: string;
}

export class SlugRedirectTargetDto {
  @ApiProperty({ enum: SlugRedirectTargetType })
  type: SlugRedirectTargetType;

  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;
}

export class SlugRedirectResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: SlugRedirectSegment })
  segment: SlugRedirectSegment;

  @ApiProperty({ enum: SlugRedirectOrigin })
  origin: SlugRedirectOrigin;

  @ApiProperty({ format: 'uuid' })
  organizationId: string;

  @ApiProperty()
  sourceSlug: string;

  @ApiProperty({
    example: '/acme/*/old-form',
    description: 'Public path the rule matches; * stands for any calendar',
  })
  sourcePath: string;

  @ApiProperty({
    example: '/acme/main/new-form',
    description: 'Current public path the rule leads to; * stands for any calendar',
  })
  targetPath: string;

  @ApiPropertyOptional({ type: SlugRedirectScopeDto, nullable: true })
  scope: SlugRedirectScopeDto | null;

  @ApiProperty({ type: SlugRedirectTargetDto })
  target: SlugRedirectTargetDto;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({
    description: 'True when a live page uses the source slug, which takes precedence',
  })
  isShadowed: boolean;

  @ApiProperty()
  hitCount: number;

  @ApiPropertyOptional({ nullable: true })
  lastHitAt: Date | null;

  @ApiProperty()
  createdAt: Date;
}

export class PaginatedSlugRedirectResponseDto {
  @ApiProperty({ type: [SlugRedirectResponseDto] })
  items: SlugRedirectResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta: PaginationMetaDto;
}
