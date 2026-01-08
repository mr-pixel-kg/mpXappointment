import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { User } from '../../users/entities/user.entity';

export class AuthResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  refreshToken: string;

  @ApiProperty({ example: 3600000, description: 'Token expiry time in milliseconds' })
  expiresIn: number;

  @Type(() => User)
  @ApiProperty({ type: User })
  user: User;
}

export class MessageResponseDto {
  @ApiProperty({ example: 'Operation completed successfully' })
  message: string;
}
