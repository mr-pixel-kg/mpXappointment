import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TransferOwnershipDto {
  @IsEmail()
  @ApiProperty({ example: 'newowner@example.com' })
  email: string;
}
