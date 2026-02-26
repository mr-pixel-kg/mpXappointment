import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RegenerateBackupCodesDto {
  @ApiProperty({ example: 'SecurePass123', description: 'Current password for confirmation' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
