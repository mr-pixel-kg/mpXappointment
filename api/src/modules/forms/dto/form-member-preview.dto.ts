import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { FormRole } from '../../../common/enums/form-role.enum';

export class FormMemberPreviewUserDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiPropertyOptional({
    example: { url: 'https://cdn.example.com/avatars/user.webp' },
    nullable: true,
  })
  avatar?: { url: string } | null;
}

export class FormMemberPreviewDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ enum: FormRole, example: FormRole.OWNER })
  role: FormRole;

  @ApiProperty({ type: () => FormMemberPreviewUserDto })
  user: FormMemberPreviewUserDto;
}
