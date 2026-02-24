import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { FormResponseDto } from './form-response.dto';

export class PaginatedFormResponseDto {
  @ApiProperty({
    type: [FormResponseDto],
    description: 'List of forms',
  })
  @Type(() => FormResponseDto)
  items: FormResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}
