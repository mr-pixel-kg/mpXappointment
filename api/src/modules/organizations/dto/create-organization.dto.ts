import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Acme Corporation' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'acme-corporation' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  slug: string;


  @ApiPropertyOptional({ example: 'A leading technology company' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    example: '#FF5733',
    description: 'Hex color code for branding',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  color?: string;
}
