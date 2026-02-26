import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { TwoFactorMethod } from '../../two-factor/enums/two-factor-method.enum';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class AuthResponseDto {
  @ApiPropertyOptional({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken?: string;

  @ApiPropertyOptional({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  refreshToken?: string;

  @ApiPropertyOptional({ example: 3600000, description: 'Token expiry time in milliseconds' })
  expiresIn?: number;

  @Type(() => UserResponseDto)
  @ApiPropertyOptional({ type: UserResponseDto })
  user?: UserResponseDto;

  @ApiPropertyOptional({ description: 'Device token for new/unrecognized devices' })
  deviceToken?: string;

  @ApiPropertyOptional({ example: true, description: 'True when 2FA verification is required' })
  twoFactorRequired?: boolean;

  @ApiPropertyOptional({ description: 'Challenge token for 2FA verification step' })
  challengeToken?: string;

  @ApiPropertyOptional({
    example: 'totp',
    enum: TwoFactorMethod,
    description: '2FA method configured',
  })
  twoFactorMethod?: TwoFactorMethod;
}

export class MessageResponseDto {
  @ApiProperty({ example: 'Operation completed successfully' })
  message: string;
}
