import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';

export class UpdateMemberRoleDto {
  @ApiProperty({
    enum: [OrganizationRole.ADMIN, OrganizationRole.MEMBER],
    example: OrganizationRole.ADMIN,
    description: 'New role for the member',
  })
  @IsNotEmpty()
  @IsEnum([OrganizationRole.ADMIN, OrganizationRole.MEMBER], {
    message: 'Role must be admin or member',
  })
  role: OrganizationRole.ADMIN | OrganizationRole.MEMBER;
}
