import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class DeleteUserDto {
  @ApiProperty({ example: 'YourPassword123' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
