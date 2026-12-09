import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { FormRole } from '../../../common/enums/form-role.enum';
import { FormVisibility } from '../../../common/enums/form-visibility.enum';
import { TagResponseDto } from '../../tags/dto/tag-response.dto';
import { FormMemberPreviewDto } from './form-member-preview.dto';

export class FormResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Contact Form' })
  name: string;

  @ApiProperty({ example: 'contact-form' })
  slug: string;

  @ApiPropertyOptional({ example: 'A form for customer inquiries' })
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

  @ApiPropertyOptional({
    enum: FormRole,
    description: "Current user's role in this form (null if org-visible but not a member)",
  })
  role?: FormRole | null;

  @ApiPropertyOptional({
    enum: FormRole,
    description:
      "Current user's effective access level on this form, including org owner/admin and org-visibility access (null if no access)",
  })
  accessRole?: FormRole | null;

  @ApiPropertyOptional({ type: [TagResponseDto], description: 'Tags assigned to this form' })
  tags?: TagResponseDto[];

  @ApiPropertyOptional({
    type: [FormMemberPreviewDto],
    description: 'Preview of form members (limited to first 5)',
  })
  members?: FormMemberPreviewDto[];

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt: Date;
}
