import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import { MediaResponseDto } from '../../media/dto/media-response.dto';
import { TagResponseDto } from '../../tags/dto/tag-response.dto';

export class AdminCalendarResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Team Calendar' })
  name: string;

  @ApiProperty({ example: 'team-calendar' })
  slug: string;

  @ApiPropertyOptional({ example: 'Our team calendar', nullable: true })
  description: string | null;

  @ApiPropertyOptional({ example: '#3b82f6', nullable: true })
  color: string | null;

  @ApiProperty({ enum: CalendarVisibility, example: CalendarVisibility.PRIVATE })
  visibility: CalendarVisibility;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: 'Europe/Berlin' })
  timezone: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  organizationId: string;

  @ApiProperty({ example: 'Acme Corp' })
  organizationName: string;

  @ApiProperty({ example: 'acme-corp' })
  organizationSlug: string;

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  @Type(() => MediaResponseDto)
  avatar: MediaResponseDto | null;

  @ApiPropertyOptional({ type: [TagResponseDto], description: 'Tags assigned to this calendar' })
  tags?: TagResponseDto[];

  @ApiProperty({ example: 3 })
  memberCount: number;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt: Date;
}

export class PaginatedAdminCalendarResponseDto {
  @ApiProperty({
    type: [AdminCalendarResponseDto],
    description: 'List of calendars',
  })
  @Type(() => AdminCalendarResponseDto)
  items: AdminCalendarResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}
