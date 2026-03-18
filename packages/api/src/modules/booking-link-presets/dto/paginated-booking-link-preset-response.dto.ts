import { ApiProperty } from '@nestjs/swagger';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { BookingLinkPresetResponseDto } from './booking-link-preset-response.dto';

export class PaginatedBookingLinkPresetResponseDto {
  @ApiProperty({ type: [BookingLinkPresetResponseDto] })
  items: BookingLinkPresetResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta: PaginationMetaDto;
}
