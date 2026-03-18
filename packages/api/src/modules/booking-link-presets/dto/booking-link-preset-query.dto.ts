import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class BookingLinkPresetQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by revoked status' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isRevoked?: boolean;

  @ApiPropertyOptional({ description: 'Filter by expired status' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isExpired?: boolean;
}
