import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PluginIdEnum } from '../../plugins/constants/plugin.constants';

export class PluginQuotaResponseDto {
  @ApiProperty({ description: 'Unique identifier' })
  id: string;

  @ApiProperty({
    description: 'Plugin ID',
    enum: PluginIdEnum,
    example: PluginIdEnum.MICROSOFT_CALENDAR,
  })
  pluginId: PluginIdEnum;

  @ApiProperty({ description: 'Whether the plugin quota is provisioned' })
  isProvisioned: boolean;

  @ApiPropertyOptional({ description: 'When the plugin was provisioned' })
  provisionedAt: Date | null;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}

export class QuotaResponseDto {
  @ApiProperty({ description: 'Unique identifier' })
  id: string;

  @ApiProperty({ description: 'Organization ID' })
  organizationId: string;

  @ApiProperty({ description: 'Maximum number of users allowed' })
  maxUsers: number;

  @ApiProperty({ description: 'Maximum number of calendars allowed' })
  maxCalendars: number;

  @ApiProperty({ description: 'Maximum number of forms allowed' })
  maxForms: number;

  @ApiProperty({ description: 'Whether the quota is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Whether API keys are enabled for the organization' })
  apiKeysEnabled: boolean;

  @ApiProperty({ description: 'Plugin quotas', type: [PluginQuotaResponseDto] })
  plugins: PluginQuotaResponseDto[];

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}
