import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationLinksDto, PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { MemberOrganizationResponseDto } from './member-organization-response.dto';

export class PaginatedOrganizationResponseDto {
  @ApiProperty({
    type: [MemberOrganizationResponseDto],
    description: 'List of organizations',
  })
  @Type(() => MemberOrganizationResponseDto)
  items: MemberOrganizationResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;

  @ApiPropertyOptional({ type: PaginationLinksDto })
  @Type(() => PaginationLinksDto)
  links?: PaginationLinksDto;
}
