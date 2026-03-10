import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { Role } from '../../rbac/enums/role.enum';
import { UpdateUserDto } from './update-user.dto';

export class AdminUpdateUserDto extends UpdateUserDto {
  @ApiPropertyOptional({
    description: 'User role',
    enum: Role,
    example: Role.ADMIN,
  })
  @IsEnum(Role)
  @IsOptional()
  role?: Role;
}
