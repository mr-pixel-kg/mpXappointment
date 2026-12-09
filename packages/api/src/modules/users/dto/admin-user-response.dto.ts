import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { OrganizationRole } from '../../../common/enums/organization-role.enum';
import { MediaResponseDto } from '../../media/dto/media-response.dto';
import { Role } from '../../rbac/enums/role.enum';

export class AdminUserResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'johndoe' })
  username: string;

  @ApiProperty({ example: 'john@example.com' })
  email: string;

  @ApiPropertyOptional({ example: 'John' })
  firstName?: string | null;

  @ApiPropertyOptional({ example: 'Doe' })
  lastName?: string | null;

  @ApiProperty({ enum: Role, example: Role.USER })
  role: Role;

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  @Type(() => MediaResponseDto)
  avatar?: MediaResponseDto | null;

  @ApiPropertyOptional({ example: '2024-01-15T10:30:00.000Z', nullable: true })
  emailVerifiedAt?: Date | null;

  @ApiProperty({ example: 3, description: 'Number of organizations the user belongs to' })
  organizationCount: number;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;
}

export class PaginatedAdminUserResponseDto {
  @ApiProperty({
    type: [AdminUserResponseDto],
    description: 'List of users',
  })
  @Type(() => AdminUserResponseDto)
  items: AdminUserResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}

export class UserMembershipDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  membershipId: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  organizationId: string;

  @ApiProperty({ example: 'Acme Corp' })
  organizationName: string;

  @ApiProperty({ example: 'acme-corp' })
  organizationSlug: string;

  @ApiProperty({ enum: OrganizationRole, example: OrganizationRole.MEMBER })
  role: OrganizationRole;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  joinedAt: Date;
}

export class UserImpersonatorDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'admin' })
  username: string;

  @ApiProperty({ example: 'admin@example.com' })
  email: string;

  @ApiPropertyOptional({ example: 'Jane', nullable: true })
  firstName?: string | null;

  @ApiPropertyOptional({ example: 'Admin', nullable: true })
  lastName?: string | null;
}

export class UserSessionDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiPropertyOptional({ example: 'Chrome' })
  browser?: string;

  @ApiPropertyOptional({ example: 'macOS' })
  os?: string;

  @ApiPropertyOptional({ example: 'Desktop' })
  device?: string;

  @ApiPropertyOptional({ example: '192.168.1.1' })
  ipAddress?: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-08T00:00:00.000Z' })
  expiresAt: Date;

  @ApiPropertyOptional({ type: () => UserImpersonatorDto, nullable: true })
  impersonatedBy?: UserImpersonatorDto | null;
}

export class AdminUserStatsDto {
  @ApiProperty({ example: 3 })
  totalOrganizations: number;

  @ApiProperty({ example: 1 })
  ownedOrganizations: number;

  @ApiProperty({ example: 5 })
  totalCalendars: number;

  @ApiProperty({ example: 25 })
  totalAppointments: number;
}

export class AdminUserDetailResponseDto extends AdminUserResponseDto {
  @ApiProperty({ type: [UserMembershipDto] })
  @Type(() => UserMembershipDto)
  memberships: UserMembershipDto[];

  @ApiProperty({ type: [UserSessionDto] })
  @Type(() => UserSessionDto)
  sessions: UserSessionDto[];

  @ApiProperty({ type: AdminUserStatsDto })
  @Type(() => AdminUserStatsDto)
  stats: AdminUserStatsDto;
}
