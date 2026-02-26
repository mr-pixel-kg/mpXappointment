import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class VerifyEmail2faSetupDto {
  @ApiProperty({ description: 'Setup token from setup/email response' })
  @IsString()
  @IsNotEmpty()
  setupToken: string;

  @ApiProperty({ example: '123456', description: '6-digit code sent to email' })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  code: string;
}
