import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateMemberRoleDto {
  @ApiProperty({
    description: 'New role for the organization member',
    example: 'admin',
  })
  @IsString()
  @IsNotEmpty()
  role: 'admin' | 'member';
}
