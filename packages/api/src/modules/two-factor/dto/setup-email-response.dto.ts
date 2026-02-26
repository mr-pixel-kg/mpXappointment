import { ApiProperty } from '@nestjs/swagger';

export class SetupEmailResponseDto {
  @ApiProperty({ description: 'Encrypted setup token to pass back during verification' })
  setupToken: string;

  @ApiProperty({ example: 'Verification code sent to your email.' })
  message: string;
}
