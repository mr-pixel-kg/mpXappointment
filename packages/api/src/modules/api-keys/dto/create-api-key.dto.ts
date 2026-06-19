import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateApiKeyDto {
  @ApiProperty({ description: 'A human-readable name for the API key', maxLength: 100 })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    type: [String],
    description: 'Permission scopes the key may use, a subset of the creator permissions',
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  scopes: string[];

  @ApiPropertyOptional({
    enum: [30, 60, 90],
    description: 'Days until the key expires, omit for no expiry',
  })
  @IsOptional()
  @IsInt()
  @IsIn([30, 60, 90])
  expiresInDays?: number;
}
