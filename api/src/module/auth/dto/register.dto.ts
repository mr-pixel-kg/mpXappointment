import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  @ApiProperty()
  email: string;

  @ApiProperty({ example: 'doe' })
  @IsString()
  @ApiProperty()
  lastName: string;

  @ApiProperty({ example: 'john' })
  @IsString()
  @ApiProperty()
  firstName: string;

  @ApiProperty({ example: 'StrongPass123' })
  @IsString()
  @MinLength(6)
  password: string;
}
