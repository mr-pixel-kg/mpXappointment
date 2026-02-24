import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { FormMemberResponseDto } from './form-member-response.dto';

export class PaginatedFormMemberResponseDto {
  @ApiProperty({
    type: [FormMemberResponseDto],
    description: 'List of form members',
  })
  @Type(() => FormMemberResponseDto)
  items: FormMemberResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}
