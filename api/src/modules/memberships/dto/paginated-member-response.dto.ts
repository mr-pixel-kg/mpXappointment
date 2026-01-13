import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationLinksDto, PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { MemberResponseDto } from './member-response.dto';

export class PaginatedMemberResponseDto {
  @ApiProperty({
    type: [MemberResponseDto],
    description: 'List of members',
  })
  @Type(() => MemberResponseDto)
  items: MemberResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;

  @ApiPropertyOptional({ type: PaginationLinksDto })
  @Type(() => PaginationLinksDto)
  links?: PaginationLinksDto;
}
