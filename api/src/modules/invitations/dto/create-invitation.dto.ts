import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsOptional, MaxLength } from 'class-validator';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';

export class CreateInvitationDto {
  @ApiProperty({ example: 'newmember@example.com' })
  @IsEmail()
  @MaxLength(255)
  @Transform(({ value }: { value: string }) => value?.toLowerCase().trim())
  email: string;

  @ApiPropertyOptional({
    enum: [OrganizationRole.ADMIN, OrganizationRole.MEMBER],
    default: OrganizationRole.MEMBER,
  })
  @IsEnum([OrganizationRole.ADMIN, OrganizationRole.MEMBER], {
    message: 'Role must be admin or member',
  })
  @IsOptional()
  role?: OrganizationRole.ADMIN | OrganizationRole.MEMBER;
}
