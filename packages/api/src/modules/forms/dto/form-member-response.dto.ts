import { ApiProperty } from '@nestjs/swagger';

import { FormRole } from '../../../common/enums/form-role.enum';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class FormMemberResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  formId: string;

  @ApiProperty({ type: () => UserResponseDto })
  user: UserResponseDto;

  @ApiProperty({ enum: FormRole, example: FormRole.EDITOR })
  role: FormRole;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  updatedAt: Date;
}
