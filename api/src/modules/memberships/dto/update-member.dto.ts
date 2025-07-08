import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MembershipRole } from '../enums/membership-role.enum';

export class UpdateMemberDto {
  @IsEnum(MembershipRole)
  @ApiProperty({
    enum: MembershipRole,
    example: MembershipRole.ADMIN,
  })
  role: MembershipRole;
}
