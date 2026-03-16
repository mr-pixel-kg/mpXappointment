import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto';
import { FormVisibility } from '../../../common/enums/form-visibility.enum';
import { TagResponseDto } from '../../tags/dto/tag-response.dto';

export class AdminFormResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Contact Form' })
  name: string;

  @ApiProperty({ example: 'contact-form' })
  slug: string;

  @ApiPropertyOptional({ example: 'A contact form', nullable: true })
  description: string | null;

  @ApiPropertyOptional({ example: '#FF5733' })
  color: string | null;

  @ApiProperty({ enum: FormVisibility, example: FormVisibility.PRIVATE })
  visibility: FormVisibility;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiPropertyOptional({ example: 'Book with {calendarName}', nullable: true })
  browserTitle: string | null;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/forms/favicon.png', nullable: true })
  faviconUrl: string | null;

  @ApiProperty({ example: true })
  stepper: boolean;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  organizationId: string;

  @ApiProperty({ example: 'Acme Corp' })
  organizationName: string;

  @ApiProperty({ example: 'acme-corp' })
  organizationSlug: string;

  @ApiPropertyOptional({ type: [TagResponseDto], description: 'Tags assigned to this form' })
  tags?: TagResponseDto[];

  @ApiProperty({ example: 3 })
  memberCount: number;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt: Date;
}

export class PaginatedAdminFormResponseDto {
  @ApiProperty({
    type: [AdminFormResponseDto],
    description: 'List of forms',
  })
  @Type(() => AdminFormResponseDto)
  items: AdminFormResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  @Type(() => PaginationMetaDto)
  meta: PaginationMetaDto;
}
