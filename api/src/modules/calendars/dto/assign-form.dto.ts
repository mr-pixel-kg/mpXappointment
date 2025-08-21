import { IsString, IsOptional, ValidateIf } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignFormDto {
  @ApiProperty({
    description: 'Form ID to assign to the calendar (null to unassign)',
    example: 'booking/appointment',
    required: false,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((o) => o.formId !== null)
  @IsString()
  formId?: string | null;
}
