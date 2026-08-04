import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TemplateValidationErrorDto {
  @ApiProperty({ description: 'Human readable description of the syntax error' })
  message: string;

  @ApiPropertyOptional({ description: 'Line the error occurred on, when known' })
  line?: number;

  @ApiPropertyOptional({ description: 'Column the error occurred on, when known' })
  column?: number;
}

export class TemplateValidationResponseDto {
  @ApiProperty({ description: 'Whether the template parses and renders without errors' })
  valid: boolean;

  @ApiPropertyOptional({
    description: 'Errors found while validating',
    type: [TemplateValidationErrorDto],
  })
  errors?: TemplateValidationErrorDto[];
}
