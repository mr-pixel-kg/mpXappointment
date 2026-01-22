import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject } from 'class-validator';

export class UpdateFormSchemaDto {
  @ApiProperty({ description: 'Full SurveyJS JSON schema' })
  @IsObject()
  @IsNotEmpty()
  schema: Record<string, unknown>;
}
