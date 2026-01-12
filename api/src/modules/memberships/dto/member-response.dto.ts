import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';

import { MediaResponseDto } from '../../media/dto/media-response.dto';
import { OrganizationRole } from '../../../common/enums/organization-role.enum';

@Exclude()
class MemberUserDto {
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

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  @Expose()
  @Type(() => MediaResponseDto)
  avatar?: MediaResponseDto | null;
}

@Exclude()
export class MemberResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ type: () => MemberUserDto })
  @Expose()
  @Type(() => MemberUserDto)
  user: MemberUserDto;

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
