import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { CalendarResponseDto } from './calendar-response.dto';

export class PaginatedCalendarResponseDto {
  @ApiProperty({
    type: [CalendarResponseDto],
    description: 'List of calendars',
  })
  @Type(() => CalendarResponseDto)
  items: CalendarResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}
