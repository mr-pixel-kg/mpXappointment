import { IsOptional, IsString, IsEmail, IsNotEmpty } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiPropertyOptional({
    example: 'john',
  })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({
    example: 'doe',
  })
  @IsOptional()
  @IsString()
  lastName?: string;


  @ApiPropertyOptional({
    description: 'Email of the user',
    example: 'john.doe@example.com',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    description: 'New password for the user',
    example: 'StrongPass123!',
    minLength: 8,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  password?: string;
}
