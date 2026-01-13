import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';

export class AcceptByCodeDto {
  @ApiProperty({
    example: 'ABCD-1234',
    description: 'Human-readable invitation code',
  })
  @IsString()
  @Length(7, 9)
  @Matches(/^[A-Z0-9]{4}-?[A-Z0-9]{4}$/i, {
    message: 'Invalid invite code format',
  })
  code: string;
}
