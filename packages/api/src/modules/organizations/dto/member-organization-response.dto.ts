import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';

import { OrganizationRole } from '../../../common/enums/organization-role.enum';
import { MediaResponseDto } from '../../media/dto/media-response.dto';

@Exclude()
export class MemberOrganizationResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Acme Corp' })
  @Expose()
  name: string;

  @ApiProperty({ example: 'acme-corp' })
  @Expose()
  slug: string;

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  @Expose()
  @Type(() => MediaResponseDto)
  logo?: MediaResponseDto | null;

  @ApiProperty({ example: 'owner', enum: OrganizationRole })
  @Expose()
  role: OrganizationRole;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @Expose()
  updatedAt: Date;

  @ApiProperty({ example: false, description: 'Whether the organization has a paid quota' })
  @Expose()
  paid: boolean;

  @ApiProperty({ example: false, description: 'Whether API keys are enabled for the organization' })
  @Expose()
  apiKeysEnabled: boolean;
}
