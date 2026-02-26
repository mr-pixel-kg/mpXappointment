import { ApiProperty } from '@nestjs/swagger';

export class SetupTotpResponseDto {
  @ApiProperty({ example: 'otpauth://totp/mpXappointment:john@example.com?secret=...' })
  uri: string;

  @ApiProperty({ description: 'Encrypted setup token to pass back during verification' })
  setupToken: string;
}
