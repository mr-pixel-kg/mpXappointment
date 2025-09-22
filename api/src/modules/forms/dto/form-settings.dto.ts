import { IsString, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class FormThemeDto {
  @ApiProperty({
    description: 'Background color',
    example: '#ffffff',
    required: false,
  })
  @IsOptional()
  @IsString()
  background?: string;

  @ApiProperty({
    description: 'Primary color',
    example: '#007bff',
    required: false,
  })
  @IsOptional()
  @IsString()
  primaryColor?: string;

  @ApiProperty({
    description: 'Border radius',
    example: '4px',
    required: false,
  })
  @IsOptional()
  @IsString()
  borderRadius?: string;

  @ApiProperty({
    description: 'Font family',
    example: 'Arial, sans-serif',
    required: false,
  })
  @IsOptional()
  @IsString()
  fontFamily?: string;
}

export class FormSettingsDto {
  @ApiProperty({
    description: 'Submit button text',
    example: 'Submit Form',
    required: false,
  })
  @IsOptional()
  @IsString()
  submitButtonText?: string;

  @ApiProperty({
    description: 'Success message after form submission',
    example: 'Thank you for your submission!',
    required: false,
  })
  @IsOptional()
  @IsString()
  successMessage?: string;

  @ApiProperty({
    description: 'Form theme configuration',
    type: FormThemeDto,
    required: false,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => FormThemeDto)
  theme?: FormThemeDto;
}
