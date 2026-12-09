import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SlugRedirectOrigin, SlugRedirectSegment } from '../entities/slug-redirect.entity';

export class SlugRedirectQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  organizationId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Rules scoped to or targeting this calendar',
  })
  @IsOptional()
  @IsUUID()
  calendarId?: string;

  @ApiPropertyOptional({ enum: SlugRedirectSegment })
  @IsOptional()
  @IsEnum(SlugRedirectSegment)
  segment?: SlugRedirectSegment;

  @ApiPropertyOptional({ enum: SlugRedirectOrigin })
  @IsOptional()
  @IsEnum(SlugRedirectOrigin)
  origin?: SlugRedirectOrigin;
}
