import { ApiProperty } from '@nestjs/swagger';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { AppointmentResponseDto } from './appointment-response.dto';

export class PaginatedAppointmentResponseDto {
  @ApiProperty({ type: [AppointmentResponseDto] })
  items: AppointmentResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta: PaginationMetaDto;
}
