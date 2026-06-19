import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import type { ApiKeyStatus } from './api-key-response.dto';

export class ApiKeyQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['active', 'revoked', 'expired'] })
  @IsOptional()
  @IsIn(['active', 'revoked', 'expired'])
  status?: ApiKeyStatus;
}
