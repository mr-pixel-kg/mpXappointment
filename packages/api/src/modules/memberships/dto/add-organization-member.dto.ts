import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';

export class AddOrganizationMemberDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ enum: OrganizationRole, default: OrganizationRole.MEMBER })
  @IsEnum(OrganizationRole)
  @IsOptional()
  role?: OrganizationRole = OrganizationRole.MEMBER;
}
