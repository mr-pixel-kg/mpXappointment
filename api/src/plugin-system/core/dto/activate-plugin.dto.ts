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
      'Shared configuration overrides (organization-level settings). Overrides the shared config set during plugin registration.',
    example: {
      username: 'admin@example.com',
      password: 'newPassword',
      serverUrl: 'https://exchange.example.com',
    },
  })
  @IsOptional()
  @IsObject()
  baseConfig?: Record<string, any>;

  @ApiPropertyOptional({
    description:
      'Scope-specific configuration (calendar or organization settings specific to this activation).',
    example: {
      targetMailbox: 'calendar@example.com',
      conflictResolution: 'error',
    },
  })
  @IsOptional()
  @IsObject()
  localConfig?: Record<string, any>;
}

export class UpdatePluginConfigDto {
  @ApiPropertyOptional({
    description:
      'Updated shared configuration overrides (organization-level settings)',
    example: {
      password: 'newPassword123',
      timeout: 60000,
    },
  })
  @IsOptional()
  @IsObject()
  baseConfig?: Record<string, any>;

  @ApiPropertyOptional({
    description:
      'Updated scope-specific configuration (calendar/organization settings)',
    example: {
      conflictResolution: 'ignore',
      targetMailbox: 'updated@example.com',
    },
  })
  @IsOptional()
  @IsObject()
  localConfig?: Record<string, any>;
}
