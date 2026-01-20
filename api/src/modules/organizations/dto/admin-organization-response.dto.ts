import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { MediaResponseDto } from '../../media/dto/media-response.dto';

export class AdminQuotaSummaryDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 10, description: 'Maximum number of users' })
  maxUsers: number;

  @ApiProperty({ example: 5, description: 'Maximum number of calendars' })
  maxCalendars: number;

  @ApiProperty({ example: true, description: 'Whether the quota is active' })
  isActive: boolean;

  @ApiProperty({ example: 3, description: 'Number of plugins provisioned' })
  pluginCount: number;
}

export class AdminOrganizationResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Acme Corp' })
  name: string;

  @ApiProperty({ example: 'acme-corp' })
  slug: string;

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  @Type(() => MediaResponseDto)
  logo?: MediaResponseDto | null;

  @ApiProperty({ example: 5, description: 'Number of members in the organization' })
  memberCount: number;

  @ApiProperty({ example: 3, description: 'Number of calendars in the organization' })
  calendarCount: number;

  @ApiProperty({ example: 2, description: 'Number of forms in the organization' })
  formCount: number;

  @ApiProperty({ example: 150, description: 'Number of appointments in the organization' })
  appointmentCount: number;

  @ApiPropertyOptional({
    type: () => AdminQuotaSummaryDto,
    nullable: true,
    description: 'Quota summary if organization has a paid plan',
  })
  @Type(() => AdminQuotaSummaryDto)
  quota?: AdminQuotaSummaryDto | null;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt: Date;
}

export class PaginatedAdminOrganizationResponseDto {
  @ApiProperty({
    type: [AdminOrganizationResponseDto],
    description: 'List of organizations',
  })
  @Type(() => AdminOrganizationResponseDto)
  items: AdminOrganizationResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}
