import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class InviteMemberDto {
  @IsEmail()
  @ApiProperty({ example: 'test@example.com' })
  email: string;
}
