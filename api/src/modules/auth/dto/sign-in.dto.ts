import {
  IsEmail,
  MinLength,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class DeviceInfoDto {
  @ApiProperty({
    description: 'User agent string from browser',
    required: false,
  })
  @IsOptional()
  userAgent?: string;

  @ApiProperty({
    description: 'Browser language setting',
    required: false,
  })
  @IsOptional()
  language?: string;

  @ApiProperty({
    description: 'Platform information',
    required: false,
  })
  @IsOptional()
  platform?: string;

  @ApiProperty({
    description: 'Screen resolution',
    required: false,
  })
  @IsOptional()
  screenResolution?: string;

  @ApiProperty({
    description: 'Timezone',
    required: false,
  })
  @IsOptional()
  timezone?: string;

  @ApiProperty({
    description: 'Browser fingerprint hash',
    required: false,
  })
  @IsOptional()
  fingerprint?: string;
}

export class SignInDto {
  @ApiProperty({
    description: 'Email address of the user',
    example: 'user@example.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Password of the user (minimum 8 characters)',
    example: 'strongpassword123',
    minLength: 8,
  })
  @MinLength(8)
  password: string;

  @ApiProperty({
    description: 'Device information for security tracking',
    required: false,
    type: DeviceInfoDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => DeviceInfoDto)
  deviceInfo?: DeviceInfoDto;
}
