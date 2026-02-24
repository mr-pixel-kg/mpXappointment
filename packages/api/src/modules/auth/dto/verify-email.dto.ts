import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({ example: 'a1b2c3d4e5f6...', description: '64-character verification token' })
  @IsString()
  @IsNotEmpty()
  @Length(64, 64, { message: 'Invalid verification token' })
  token: string;
}
