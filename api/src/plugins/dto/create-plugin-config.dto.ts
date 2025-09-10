import {
  IsString,
  IsObject,
  IsBoolean,
  IsNumber,
  IsOptional,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePluginConfigDto {
  @ApiProperty({ description: 'Name of the plugin to configure' })
  @IsString()
  pluginName: string;

  @ApiPropertyOptional({ description: 'Version of the plugin' })
  @IsOptional()
  @IsString()
  pluginVersion?: string;

  @ApiProperty({ description: 'Plugin credentials (will be encrypted)' })
  @IsObject()
  credentials: Record<string, any>;

  @ApiPropertyOptional({ description: 'Plugin settings', default: {} })
  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Whether the plugin is enabled',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: 'Maximum retry attempts', default: 3 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  maxRetries?: number;

  @ApiPropertyOptional({
    description: 'User ID who created this configuration',
  })
  @IsOptional()
  @IsString()
  createdBy?: string;
}
