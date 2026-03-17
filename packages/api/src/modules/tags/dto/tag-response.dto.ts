import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { TagScope } from '../enums/tag-scope.enum';

export class TagResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Marketing' })
  name: string;

  @ApiPropertyOptional({ example: 'Tags related to marketing campaigns' })
  description: string | null;

  @ApiPropertyOptional({ example: '#FF5733' })
  color: string | null;

  @ApiPropertyOptional({ enum: TagScope, nullable: true })
  scope: TagScope | null;

  @ApiProperty({ example: false })
  isGroup: boolean;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  organizationId: string;

  @ApiPropertyOptional({ example: 3 })
  calendarCount?: number;

  @ApiPropertyOptional({ example: 2 })
  formCount?: number;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt: Date;
}
