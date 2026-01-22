import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';
import { UserResponseDto } from '../../users/dto/user-response.dto';
import { InvitationStatus } from '../enums/invitation-status.enum';

@Exclude()
class InvitedByDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'johndoe' })
  @Expose()
  username: string;

  @ApiProperty({ example: 'john@example.com' })
  @Expose()
  email: string;

  @ApiPropertyOptional({ example: 'John' })
  @Expose()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe' })
  @Expose()
  lastName?: string;
}

@Exclude()
export class InvitationResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'newmember@example.com' })
  @Expose()
  email: string;

  @ApiProperty({ example: 'member', enum: OrganizationRole })
  @Expose()
  role: OrganizationRole;

  @ApiProperty({ example: 'pending', enum: InvitationStatus })
  @Expose()
  status: InvitationStatus;

  @ApiProperty({ example: '2024-01-22T00:00:00.000Z' })
  @Expose()
  expiresAt: Date;

  @ApiProperty({ type: () => InvitedByDto })
  @Expose()
  @Type(() => InvitedByDto)
  invitedBy: InvitedByDto;

  @ApiPropertyOptional({ type: () => UserResponseDto })
  @Expose()
  @Type(() => UserResponseDto)
  acceptedBy?: UserResponseDto;

  @ApiPropertyOptional({ example: '2024-01-16T10:30:00.000Z' })
  @Expose()
  acceptedAt?: Date;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  @Expose()
  updatedAt: Date;
}
