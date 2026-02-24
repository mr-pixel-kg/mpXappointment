import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { FormRole } from '../../../common/enums/form-role.enum';

export class AddFormMemberDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ enum: FormRole, default: FormRole.VIEWER })
  @IsEnum(FormRole)
  @IsOptional()
  role?: FormRole = FormRole.VIEWER;
}
