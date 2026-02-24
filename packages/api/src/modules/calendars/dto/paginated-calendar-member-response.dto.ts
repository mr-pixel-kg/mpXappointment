import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { CalendarMemberResponseDto } from './calendar-member-response.dto';

export class PaginatedCalendarMemberResponseDto {
  @ApiProperty({
    type: [CalendarMemberResponseDto],
    description: 'List of calendar members',
  })
  @Type(() => CalendarMemberResponseDto)
  items: CalendarMemberResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}
