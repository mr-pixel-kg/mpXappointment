import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationLinksDto, PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { SessionResponseDto } from './session-response.dto';

export class PaginatedSessionResponseDto {
  @ApiProperty({ type: [SessionResponseDto], description: 'List of sessions' })
  @Type(() => SessionResponseDto)
  items: SessionResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;

  @ApiPropertyOptional({ type: PaginationLinksDto })
  @Type(() => PaginationLinksDto)
  links?: PaginationLinksDto;
}
