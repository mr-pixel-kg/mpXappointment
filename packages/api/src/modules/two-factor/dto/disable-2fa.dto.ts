import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class Disable2faDto {
  @ApiProperty({ example: 'SecurePass123', description: 'Current password for confirmation' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
