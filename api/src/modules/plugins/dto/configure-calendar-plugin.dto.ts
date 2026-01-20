import { IsBoolean, IsObject, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class InstallCalendarPluginDto {
  @ApiPropertyOptional({
    description: 'Plugin configuration object. Schema varies by plugin.',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}

export class UpdateCalendarPluginDto {
  @ApiPropertyOptional({
    description: 'Plugin configuration object. Schema varies by plugin.',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Whether the plugin is enabled.',
    type: 'boolean',
  })
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}
