import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { UserImpersonatorDto } from '../../users/dto/admin-user-response.dto';

export class ImpersonationStatusDto {
  @ApiProperty({ example: true })
  active: boolean;

  @ApiPropertyOptional({ type: () => UserImpersonatorDto, nullable: true })
  @Type(() => UserImpersonatorDto)
  impersonator: UserImpersonatorDto | null;

  @ApiPropertyOptional({ example: '2024-01-01T01:00:00.000Z', nullable: true })
  expiresAt: Date | null;
}
