import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'john@example.com', format: 'email' })
  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }: { value: string }) => value?.toLowerCase().trim())
  email: string;

  @ApiProperty({ example: 'SecurePass123' })
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiProperty({ required: false, description: 'Trusted device token for device recognition' })
  @IsOptional()
  @IsString()
  deviceToken?: string;

  @ApiProperty({
    required: false,
    description: 'Remember this device (stores trusted device token)',
  })
  @IsOptional()
  @IsBoolean()
  rememberDevice?: boolean;
}
