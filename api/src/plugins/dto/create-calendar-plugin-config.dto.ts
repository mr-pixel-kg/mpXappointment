import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsObject,
  IsOptional,
  IsBoolean,
  IsNumber,
  Min,
} from 'class-validator';

export class CreateCalendarPluginConfigDto {
  @ApiProperty({
    description: 'Name of the plugin to configure',
    example: 'kerio-exchange',
  })
  @IsString()
  pluginName: string;

  @ApiPropertyOptional({
    description: 'Version of the plugin',
    example: '1.0.0',
  })
  @IsOptional()
  @IsString()
  pluginVersion?: string;

  @ApiPropertyOptional({
    description:
      'Plugin credentials (merged with organization-level credentials)',
    example: {
      username: 'calendar@example.com',
      password: 'password123',
      serverUrl: 'https://mail.example.com/EWS/Exchange.asmx',
    },
  })
  @IsOptional()
  @IsObject()
  credentials?: Record<string, any>;

  @ApiProperty({
    description: 'Calendar-specific plugin settings',
    example: {
      targetMailbox: 'calendar@example.com',
    },
  })
  @IsObject()
  settings: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Additional metadata for the plugin configuration',
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Whether the plugin is enabled for this calendar',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({
    description: 'Maximum number of retry attempts',
    default: 3,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxRetries?: number;
}
