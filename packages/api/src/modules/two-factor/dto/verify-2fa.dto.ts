import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class Verify2faDto {
  @ApiProperty({ example: 'a1b2c3d4...', description: 'Challenge token from login response' })
  @IsString()
  @IsNotEmpty()
  challengeToken: string;

  @ApiProperty({ example: '123456', description: 'Verification code' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'totp', enum: ['totp', 'email', 'backup'] })
  @IsString()
  @IsIn(['totp', 'email', 'backup'])
  method: string;

  @ApiProperty({
    required: false,
    description: 'Remember this device to skip 2FA on future logins',
  })
  @IsOptional()
  @IsBoolean()
  rememberDevice?: boolean;
}
