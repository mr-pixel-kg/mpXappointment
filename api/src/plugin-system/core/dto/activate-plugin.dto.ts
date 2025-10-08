import { IsString, IsOptional, IsObject } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ActivatePluginDto {
  @ApiPropertyOptional({
    description: 'Calendar ID for calendar-level activation',
    example: 'cal-123',
  })
  @IsOptional()
  @IsString()
  calendarId?: string;

  @ApiPropertyOptional({
    description:
      'Base configuration (inherited by child scopes). Set at org level, inherited by calendars.',
    example: {
      botToken: 'xoxb-org-token',
      defaultChannel: '#general',
    },
  })
  @IsOptional()
  @IsObject()
  baseConfig?: Record<string, any>;

  @ApiPropertyOptional({
    description:
      'Local configuration (scope-specific overrides). Overrides base config for this specific scope.',
    example: {
      defaultChannel: '#sales',
    },
  })
  @IsOptional()
  @IsObject()
  localConfig?: Record<string, any>;
}

export class UpdatePluginConfigDto {
  @ApiPropertyOptional({
    description: 'Updated base configuration (inherited by child scopes)',
    example: {
      botToken: 'xoxb-new-token',
    },
  })
  @IsOptional()
  @IsObject()
  baseConfig?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Updated local configuration (scope-specific overrides)',
    example: {
      defaultChannel: '#engineering',
    },
  })
  @IsOptional()
  @IsObject()
  localConfig?: Record<string, any>;
}
