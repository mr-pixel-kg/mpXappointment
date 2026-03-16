import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';

import { MediaResponseDto } from '../../media/dto/media-response.dto';
import { Role } from '../../rbac/enums/role.enum';
import { Theme } from '../enums/theme.enum';

@Exclude()
export class UserResponseDto {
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

  @ApiProperty({ example: 'user', enum: Role })
  @Expose()
  role: Role;

  @ApiProperty({ example: 'en', enum: ['en', 'de'] })
  @Expose()
  language: string;

  @ApiProperty({ example: Theme.SYSTEM, enum: Theme })
  @Expose()
  theme: Theme;

  @ApiProperty({ example: false })
  @Expose()
  twoFactorEnabled: boolean;

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  @Expose()
  @Type(() => MediaResponseDto)
  avatar?: MediaResponseDto | null;

  @ApiPropertyOptional({ example: '2024-01-15T10:30:00.000Z' })
  @Expose()
  emailVerifiedAt?: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @Expose()
  updatedAt: Date;

  @ApiProperty({ example: true })
  @Expose()
  get isEmailVerified(): boolean {
    return !!this.emailVerifiedAt;
  }
}
