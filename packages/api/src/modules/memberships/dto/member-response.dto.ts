import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Transform, Type } from 'class-transformer';

import { UserResponseDto } from '../../users/dto/user-response.dto';
import { OrganizationRole } from '../../../common/enums/organization-role.enum';
import { Membership } from '../entities/membership.entity';

@Exclude()
export class MemberResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  @Transform(({ obj }: { obj: Membership }) => obj.organization?.id)
  organizationId: string;

  @ApiProperty({ type: () => UserResponseDto })
  @Expose()
  @Type(() => UserResponseDto)
  user: UserResponseDto;

  @ApiProperty({ example: 'member', enum: OrganizationRole })
  @Expose()
  role: OrganizationRole;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  @Expose()
  updatedAt: Date;
}
