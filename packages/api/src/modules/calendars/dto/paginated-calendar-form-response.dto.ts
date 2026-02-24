import { ApiProperty } from '@nestjs/swagger';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { CalendarFormResponseDto } from './calendar-form-response.dto';

export class PaginatedCalendarFormResponseDto {
  @ApiProperty({ type: [CalendarFormResponseDto] })
  items: CalendarFormResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta: PaginationMetaDto;
}
