import { IsEmail, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MembershipRole } from '../enums/membership-role.enum';

export class InviteMemberDto {
  @IsEmail()
  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @IsEnum(MembershipRole)
  @ApiProperty({
    enum: MembershipRole,
    example: MembershipRole.MEMBER,
    description: 'Role to assign to the invited user',
  })
  role: MembershipRole;
}
