import { IsString, IsOptional, IsUUID, ValidateIf } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignFormDto {
  @ApiProperty({
    description: 'Form UUID to assign to the calendar (null to unassign)',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    required: false,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((o) => o.formId !== null)
  @IsString()
  @IsUUID(4, { message: 'formId must be a valid UUID' })
  formId?: string | null;
}
