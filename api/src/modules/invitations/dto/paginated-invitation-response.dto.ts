import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationLinksDto, PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { InvitationResponseDto } from './invitation-response.dto';

export class PaginatedInvitationResponseDto {
  @ApiProperty({
    type: [InvitationResponseDto],
    description: 'List of invitations',
  })
  @Type(() => InvitationResponseDto)
  items: InvitationResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;

  @ApiPropertyOptional({ type: PaginationLinksDto })
  @Type(() => PaginationLinksDto)
  links?: PaginationLinksDto;
}
