import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { TwoFactorMethod } from '../enums/two-factor-method.enum';

export class TwoFactorStatusResponseDto {
  @ApiProperty({ example: true })
  enabled: boolean;

  @ApiPropertyOptional({ example: 'totp', enum: TwoFactorMethod })
  method?: TwoFactorMethod;

  @ApiPropertyOptional({ example: '2024-01-15T10:30:00.000Z' })
  enabledAt?: Date;

  @ApiProperty({ example: 8 })
  backupCodesRemaining: number;
}
