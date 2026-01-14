import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { FormRole } from '../../../common/enums/form-role.enum';

export class UpdateFormMemberDto {
  @ApiProperty({ enum: FormRole })
  @IsEnum(FormRole)
  role: FormRole;
}
